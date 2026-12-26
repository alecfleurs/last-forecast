import * as T from 'three';
import { APP_VERSION } from './version.js';
import { Battle, TYPES, BEACON, STORM, BUILD, WAVES, DT, dist, crossesStorm } from './sim.js';
import { V, clamp, R, cam, S, ctx as H, fx, resize, render, light, ships, lamp, effects, seg, ring, puff, boom, smoke, flare, drop, FRIEND, ENEMY } from './gfx.js';
const $ = i => document.getElementById(i), rn = k => (Math.random() - .5) * 2 * k;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('lastforecast'))?.[k] ?? d; } catch { return d; } }, set(k, v) { try { const o = JSON.parse(localStorage.getItem('lastforecast') || '{}'); o[k] = v; localStorage.setItem('lastforecast', JSON.stringify(o)); } catch {} } };
const BLUE = '#9fd8ff', INK = '#eef2f4', FOE = '#ff8a5c', calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- sound ----------
// Space is silent: no weapons, explosions, engines or drone. A mission inside an atmosphere sets air above 0,
// and only then is any audio created. Orders give a short vibration instead.
let air = 0;
let AC, out, noise, lastShot = 0;
function sound() { if (AC || !air) return; try { AC = new (window.AudioContext || webkitAudioContext)(); out = AC.createGain(); out.gain.value = .5; const c = AC.createDynamicsCompressor(); out.connect(c).connect(AC.destination);
  noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const g = AC.createGain(), f = AC.createBiquadFilter(); g.gain.value = .05; f.type = 'lowpass'; f.frequency.value = 420; [55, 82.6, 110.4, 146.6].forEach((q, i) => { const o = AC.createOscillator(), a = AC.createGain(), w = AC.createOscillator(), wg = AC.createGain(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = q; a.gain.value = .5; w.frequency.value = .03 + i * .017; wg.gain.value = .4; w.connect(wg).connect(a.gain); o.connect(a).connect(f); o.start(); w.start(); }); f.connect(g).connect(out); } catch {} }
function tone(f0, f1, t, v, type = 'sine') { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime; o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0008, n + t); o.connect(g).connect(out); o.start(); o.stop(n + t); }
function hiss(f, t, v) { if (!AC) return; const s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(), n = AC.currentTime; s.buffer = noise; b.type = 'lowpass'; b.frequency.setValueAtTime(f, n); b.frequency.exponentialRampToValueAtTime(60, n + t); g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0008, n + t); s.connect(b).connect(g).connect(out); s.start(0, Math.random() * .3, t); }
const loud = s => clamp(1 - Math.hypot(s.x - cam.position.x, s.y - cam.position.y, s.z - cam.position.z) / 1700, .05, 1), click = () => tone(620, 840, .07, .12), buzz = n => { try { navigator.vibrate?.(n); } catch {} };

// ---------- state ----------
let B, mode = 'start', speed = 1, level = store.get('level', 'normal'), sel = new Set(), acc = 0, now = 0, place = null, radio = [], radioT = 0, coach = -1, st, beams = [], fire = 0, wide = false, back = null, uiT = 0, overT = 0, ending = '', chain = false, aim = null, dockTop = 0, prep = store.get('prep', 'ward'), split = 0;
const C = { t: V(0, 10, 0), g: V(0, 10, 0), yaw: -.62, pitch: .3, d: 430, gd: 430, gp: null, follow: 4, vy: 0, vp: 0 };
const newStats = () => ({ hold: 0, drag: 0, lift: 0, height: 0, way: 0, attack: 0, intercept: 0, guard: 0, defend: 0, view: 0, full: 0, cancel: 0, storm: 0, maxH: 0, frames: 0, ft: 0, slow: 0, pause: 0, looks: 0, first: null });
const GLYPH = { dart: 'M0-6L5 5 0 2-5 5Z', ward: 'M0-6L6 0 0 6-6 0Z', lance: 'M-2-7H2V-1L6 6H-6L-2-1Z', haul: 'M-6-5H6V1H3V6H-3V1H-6Z', ever: 'M-3-8H3V-2H8V3H3V8H-3V3H-8V-2H-3Z', needle: 'M0-6L5 5 0 2-5 5Z', lurch: 'M0-6L6 0 0 6-6 0Z', cutter: 'M-2-7H2V-1L6 6H-6L-2-1Z', sable: 'M-7-8H-3V8H-7ZM3-8H7V8H3ZM-3-2H3V2H-3Z' }, PATH = {}; for (const k in GLYPH) PATH[k] = new Path2D(GLYPH[k]);
const act = () => place && !place.done;
function begin() {
  B = new Battle({ level, prep, seed: 1 + Math.floor(Math.random() * 9999) }); B.ask = true; st0 = B.fleet0; mode = 'play'; acc = fire = 0; st = newStats(); drop(); beams = []; radio = []; radioT = 0; $('radio').hidden = true; setSpeed(1); sel = new Set(); aim = null; endPlace(); wide = chain = false; ids = '';
  Object.assign(C, { yaw: -.62, pitch: .34, gd: W() ? 560 : 470, follow: 4 }); $('start').hidden = $('brief').hidden = $('end').hidden = $('choice').hidden = true; $('play').hidden = false;
  $('cards').innerHTML = [0, 1, 2, 3, 4, 5].map(i => { const q = B.squads[i]; return `<button class="card" data-q="${i}" aria-pressed="false" aria-label="${q.name}"><svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="${GLYPH[q.type]}"/></svg><span>${q.name}</span><em></em><span class="bar"><i></i></span></button>`; }).join('') + '<button class="card" data-q="all" aria-pressed="false"><svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M-9-3H-3V3H-9ZM-3 0ZM-1-3H3V3H-1ZM5-3H9V3H5Z"/></svg><span>All</span></button>';
  coach = store.get('coached4', 0) ? -1 : store.get('coached3', 0) ? 4 : 0; showCoach(); say('Vash', 'There it is. Older than our sun, and nobody home. Haulers are out. Take us in over the debris, not through it.');
}
const W = () => S.W < S.H, say = (who, t) => radio.push([who, t]);
const TIPS = ['Tap a squad below.', 'Hold a finger on empty space, then drag to where they should go. Release to send.', 'Slide the strip on the right to raise or lower that order.', 'Now send Evermore over or under the debris to the Forecaster.', 'New contacts join the orange list. Tap one, then choose an order for your squads.', 'Tap the ore counter, or select Evermore, to build ships.'];
function showCoach() { $('coach').hidden = coach < 0; if (coach >= 0) $('coachT').textContent = TIPS[coach]; }
function tip(n) { if (coach !== n) return; coach++; if (coach >= TIPS.length) { coach = -1; store.set('coached4', 1); } showCoach(); }
$('skip').onclick = () => { coach = -1; store.set('coached4', 1); showCoach(); };

// ---------- orders ----------
const mine = () => [...sel].filter(i => B.squads[i].ships.length);
function centre(ids = mine()) { const c = V(); ids.forEach(i => c.add(B.squads[i].c)); return ids.length ? c.multiplyScalar(1 / ids.length) : c; }
function select(i, more) { click(); uiT = 0; if (aim !== null && i !== 'all') more = true; chain = false; endPlace(); if (i === 'all') sel = new Set([0, 1, 2, 3].filter(k => B.squads[k].ships.length)); else { if (!B.squads[i].ships.length) return; if (more) sel.has(i) ? sel.delete(i) : sel.add(i); else sel = new Set([i]); } tip(0); if (sel.size === 1 && sel.has(4) && coach === 3) showCoach(); }
// one gesture: marker appears, drag places it, release sends. Afterwards the height strip still edits the order.
function startPlace(sx, sy, how) {
  const ids = mine(); if (!ids.length) { say('Ledger', 'No squad selected, Keeper.'); return; }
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
  place.raw = clamp(place.raw + px * C.d / S.H * 1.5, -900, 900); let h = place.raw; place.snap = ''; const lv = [[place.base, 'level'], [BEACON.y, 'Forecaster'], [STORM.y + STORM.b + 60, 'over debris'], [STORM.y - STORM.b - 60, 'under debris'], ...B.alive(1).filter(q => q.seen).map(q => [q.c.y, q.name])];
  for (const [y, n] of lv) if (Math.abs(place.base + h - y) < 13) { h = y - place.base; place.snap = n; break; } if (place.snap && place.last !== place.snap) buzz(8); place.last = place.snap; place.h = h; st.maxH = Math.max(st.maxH, Math.abs(h)); if (place.done) { place.ttl = 5; if (!place.lifted) { place.lifted = true; st.lift++; } commit(); }
}
const target = () => V(place.foot.x, place.base + place.h, place.foot.z);
function commit() { const p = target(); place.ids.forEach((i, k) => { if (!B.squads[i].ships.length) return; const legs = [...(place.legs[i] || []), V().copy(p).add(place.off[k])]; legs.forEach((l, n) => B.move(i, l, n > 0)); }); }
function release() {
  if (st.first === null) st.first = Math.round(B.t);
  if (place.foe) { command('attack', place.foe.id); endPlace(); return; }
  if (place.pal) { place.ids.forEach(i => B.guard(i, place.pal.id)); st.guard++; buzz(20); endPlace(); return; }
  commit(); st[place.how]++; if (chain) st.way++; chain = false; tone(330, 660, .14, .12); place.done = true; place.ttl = 5; tip(1); if (sel.has(4)) tip(3);
}
// ---------- target panel ----------
const fighting = () => mine().filter(i => i !== 5), BEST = { needle: 'Wardens', lurch: 'Lances', cutter: 'Flint, Tinder', sable: 'Lances' };
function openAim(id) { click(); buzz(12); endPlace(); aim = aim === id ? null : id; chain = false; uiT = 0; if (aim !== null) mark = [id, .7]; }
function command(kind, id) {
  const who = fighting(); if (!who.length) { say('Ledger', 'Choose the squads first, below.'); return; }
  for (const i of who) kind === 'attack' ? B.attack(i, id) : kind === 'intercept' ? B.intercept(i, id) : kind === 'guard' && i !== 4 ? B.guard(i, 4, id) : B.defend(i, id);
  st[kind]++; if (st.first === null) st.first = Math.round(B.t); mark = [id, .7]; aim = null; chain = false; uiT = 0; buzz(22); tip(4);
}
$('orders').onclick = e => { const b = e.target.closest('button'); if (b && aim !== null) command(b.dataset.o, aim); };
$('tView').onclick = () => { if (aim === null) return; st.view++; wide = false; C.follow = aim; C.gd = clamp(TYPES[B.squads[aim].type].size * 4 + 130, 170, 460); uiT = 0; }; $('tClose').onclick = () => { aim = null; uiT = 0; };
$('foes').onclick = e => { const b = e.target.closest('button'); if (b) openAim(+b.dataset.c); };
$('gOre').onclick = () => { aim = null; sel = new Set(); select(4); };
let mark = null, st0 = 19;
$('bGuard').onclick = () => { click(); endPlace(); mine().forEach(i => B.squads[i].type === 'haul' ? B.mine(i) : B.guard(i)); };
$('make').onclick = e => { const b = e.target.closest('button'); if (!b) return; uiT = 0; if (B.build(b.dataset.b)) { tone(180, 420, .2, .14); tip(5); } else say('Arregi', B.ore < BUILD[b.dataset.b].cost ? 'Not enough ore for that.' : 'No berth free for another one.'); };
// full screen: works in a browser tab; an app that embeds the page may refuse it
const full = () => document.fullscreenElement || document.webkitFullscreenElement;
async function toggleFull() { click(); const d = document.documentElement; try { if (full()) await (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f) throw 0; await f.call(d, { navigationUI: 'hide' }); if (st) st.full = 1; } } catch { note('Full screen is blocked here. Open the game in Chrome to use it.'); } }
function note(t) { const n = $('note'); n.textContent = t; n.hidden = false; clearTimeout(note.t); note.t = setTimeout(() => n.hidden = true, 4200); }
for (const b of document.querySelectorAll('.full')) b.onclick = toggleFull;
for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { document.querySelectorAll('.full').forEach(b => { b.setAttribute('aria-pressed', !!full()); b.setAttribute('aria-label', full() ? 'Leave full screen' : 'Full screen'); }); setTimeout(resize, 120); }); $('bHold').onclick = () => { click(); endPlace(); mine().forEach(i => B.defend(i)); }; $('bStop').onclick = () => { click(); endPlace(); mine().forEach(i => B.stop(i)); };
$('bLeg').onclick = () => { click(); chain = !chain; uiT = 0; endPlace(); };
$('bLook').onclick = look; function look() { click(); wide = false; C.follow = mine().length ? 'sel' : 4; const id = mine(); C.gd = id.length === 1 ? clamp(TYPES[B.squads[id[0]].type].size * 4 + 90, 130, 420) : 520; uiT = 0; }
$('bMap').onclick = () => { click(); wide = !wide; uiT = 0; if (wide) { back = { g: C.g.clone(), d: C.gd, f: C.follow, p: C.pitch }; C.follow = null; C.g.set(380, 160, -260); C.gd = W() ? 1900 : 1450; C.gp = .85; } else if (back) { C.g.copy(back.g); C.gd = back.d; C.follow = back.f; C.gp = back.p; } };
const SP = [1, 2.5, .25]; function setSpeed(s) { if (s) setSpeed.last = s; speed = s; $('bPause').setAttribute('aria-pressed', !s); $('bPause').setAttribute('aria-label', s ? 'Pause' : 'Resume'); $('bSpeed').textContent = { 1: '1×', 2.5: '2.5×', .25: '¼×' }[setSpeed.last || 1]; }
$('bPause').onclick = () => { click(); if (speed) st.pause++; setSpeed(speed ? 0 : setSpeed.last || 1); }; $('bSpeed').onclick = () => { click(); const n = SP[(SP.indexOf(setSpeed.last || 1) + 1) % 3]; if (n < 1) st.slow++; setSpeed(n); };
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
gl.onpointerup = gl.onpointercancel = e => { const first = F.keys().next().value === e.pointerId; clearTimeout(holdT); if (!F.delete(e.pointerId)) return; pinch = null; if (act() && first) { F.clear(); if (e.type === 'pointerup') { if (Math.abs(place.h) > 12) st.height++; release(); } else endPlace(); tap = null; return; } if (tap && e.type === 'pointerup') tapAt(tap.x, tap.y); tap = null; };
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
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') setSpeed(0); });

// ---------- events from the simulation ----------
function events() {
  for (const e of B.events) {
    if (e.type === 'contact') { ids = ''; uiT = 0; buzz(30); mark = [e.q.id, 1.2]; }
    else if (e.type === 'shot') { puff(e.s.x + e.s.fx * e.s.T.size, e.s.y + e.s.fy * e.s.T.size, e.s.z + e.s.fz * e.s.T.size, e.s.vx, e.s.vy, e.s.vz, e.s.T.size * .55 + 3, .07, ...(e.s.side ? [2.4, .9, .4] : [1.1, 1.8, 2.6])); if (now - lastShot > .06) { lastShot = now; tone(720 + rn(160), 150, .07, .045 * loud(e.s), 'square'); } }
    else if (e.type === 'beam') { beams.push({ s: e.s, e: e.e, t: .6, w: e.big ? 9 : 4.5, c: e.side ? [3.2, .8, .2] : [.8, 1.9, 3.4] }); tone(e.big ? 70 : 130, 40, .6, .3 * loud(e.s), 'sawtooth'); }
    else if (e.type === 'hit') { puff(e.x, e.y, e.z, 0, 0, 0, 9, .16, 2, 1.7, 1.3); for (let i = 0; i < 3; i++) puff(e.x, e.y, e.z, rn(50), rn(50), rn(50), 1.6, .4, 2.4, 1.2, .5); }
    else if (e.type === 'boom') { boom(e.s); const b = e.s.T.size > 25; hiss(b ? 700 : 1500, b ? 1.8 : .5, .6 * loud(e.s)); if (b && !e.s.side) buzz(40); drop(e.s.id); if (e.last && !e.s.side && !B.over && e.s !== B.flag) say('Ledger', e.s.q.type === 'haul' ? 'Both Haulers lost. No more ore.' : `${e.s.q.name} is gone. I have the names.`); }
    else if (e.type === 'sentry') say('Brandt', 'Movement on the ribs. Those are not ours. Those are not anybody\'s.');
    else if (e.type === 'relight') say('Arregi', 'It has noticed us. The ribs are turning to match our drive. Hold this position.');
    else if (e.type === 'built') { tone(330, 495, .25, .12); say('Arregi', `Launched. ${e.q.name} now ${e.q.ships.length}.`); }
    else if (e.type === 'ore') tone(520, 660, .08, .06);
    else if (e.type === 'wave') { if (e.wrong) say('Ledger', 'The forecast was wrong. It said above. It was right until we acted on it.'); else say(...[, ['Brandt', 'Six contacts, behind and below. Exactly where it said. I hate that.'], ['Vash', 'Cleavers and Shears under the ribs, as shown. Lances on the Cleavers.'], ['Ledger', 'The large one, directly above, to the second. The Iru came to take this Forecaster apart.']][e.n]); }
    else if (e.type === 'ready') { mode = 'choice'; endPlace(); const o = Math.round(B.ore); $('cOre').textContent = `You have ${o} ore in the hold. Calder needs 250 to get through the winter.`; $('play').hidden = true; $('choice').hidden = false; }
  }
  B.events.length = 0; if (B.burning && B.t - (st.stormT ?? -99) > 12) { st.stormT = B.t; st.storm++; say('Vash', 'We are taking stone. Climb or dive, now.'); }
}
function decide(k) { split = k; ending = 'open'; const home = Math.round(B.ore * k); st.home = home; $('choice').hidden = true; mode = 'fin'; overT = 0; B.over = 'won'; hiss(1800, 3, .5); tone(60, 480, 2.8, .3); }
$('cHome').onclick = () => decide(1); $('cHalf').onclick = () => decide(.5); $('cFleet').onclick = () => decide(0);
function finish() {
  const won = B.over === 'won'; if (!won) ending = 'lost'; mode = 'end'; endPlace(); $('play').hidden = true; $('end').hidden = false; const fps = Math.round(st.frames / Math.max(.1, st.ft));
  $('eT').textContent = won ? 'The way is open' : 'Evermore is lost';
  $('eP').textContent = !won ? 'The Iru take the Forecaster apart, rib by rib. Go over the debris, and keep your squads close to Evermore.' : (st.home >= 250 ? `Calder gets ${st.home} ore. The heat stays on, and they name a street after your ship.` : st.home ? `Calder gets ${st.home} ore, less than it needs. They ration, and they remember who decided.` : 'Calder gets nothing. The fleet is strong, and the messages from home stop.') + (B.wrong ? ' Ledger keeps returning to one line: the forecast changed when you did.' : ' Every forecast came true. Ledger does not find that comforting.');
  const m = `${Math.floor(B.t / 60)}:${String(Math.floor(B.t % 60)).padStart(2, '0')}`; $('stats').innerHTML = [[m, 'mission time'], [B.ships.filter(s => !s.side).length, 'ships home'], [B.kills, 'enemies destroyed'], [Math.round(B.mined), 'ore mined'], [B.built, 'ships built'], [B.wrong ? 'Broken' : 'Held', 'last forecast']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join(''); $('bCopy').textContent = 'Copy test report';
  $('bCopy').onclick = async () => { const t = `The Last Forecast ${APP_VERSION} | ${level} | ${won ? 'opened, ' + split * 100 + '% of ore sent home' : 'lost'} in ${Math.round(B.t)} s | ships home ${B.ships.filter(s => !s.side).length}/${st0 + B.built}, kills ${B.kills}\nMoves: ${st.hold} by hold, ${st.drag} by dragging a ship, ${st.height} with height (max ${Math.round(st.maxH)}), ${st.lift} height edits after release, ${st.way} extra legs\nOre ${Math.round(B.mined)} mined, ${B.spent} spent, ${B.built} ships built, prepared with ${prep}, forecast ${B.wrong ? 'broken' : 'held'}, full screen ${st.full ? 'yes' : 'no'}\nAttack ${st.attack}, intercept ${st.intercept}, guard ${st.guard}, defend ${st.defend}, target views ${st.view}, pauses ${st.pause}, slow ${st.slow}, debris entries ${st.storm}, first order at ${st.first ?? '-'} s\n${fps} fps, scale ${S.ratio.toFixed(2)}, ${S.W}x${S.H} @${devicePixelRatio}`; try { await navigator.clipboard.writeText(t); $('bCopy').textContent = 'Copied'; } catch { const p = document.createElement('p'); p.style.cssText = 'user-select:text;-webkit-user-select:text;white-space:pre-wrap;font-size:13px'; p.textContent = t; $('eP').after(p); } };
}

// ---------- guides and overlay ----------
const dim = (c, k) => c.map(v => v * k), at = s => ({ x: s.rx ?? s.x, y: s.ry ?? s.y, z: s.rz ?? s.z });
function guides(dt) {
  if (dt > 0) for (const s of B.ships) if (s.T.size > 10 && s.hp < s.max * .45 && Math.random() < dt * 34) smoke(s);
  for (const b of beams) { b.t -= dt; if (b.t > 0 && b.s.hp > 0) { const k = Math.sin(b.t / .6 * Math.PI), z = b.s.T.size * .9, o = { x: b.s.rx + b.s.fx * z, y: b.s.ry + b.s.fy * z, z: b.s.rz + b.s.fz * z }; const p = at(b.e); seg(o, p, dim(b.c, k), dim(b.c, k), b.w * k); seg(o, p, [k * 3, k * 3, k * 3], [k * 3, k * 3, k * 3], b.w * k * .3); flare(p, b.w * 8 * k, dim(b.c, k)); flare(o, b.w * 5 * k, dim(b.c, k)); } } beams = beams.filter(b => b.t > 0);
  for (const i of mine()) { const q = B.squads[i], o = q.order; if (o.type === 'move') { let a = q.c; for (const p of [o.p, ...q.queue]) { seg(a, p, [.05, .1, .16], [.25, .5, .75], 1.2); a = p; } } else if ((o.type === 'attack' || o.type === 'intercept') && B.squads[o.id].ships.length) { const p = o.type === 'intercept' && o.meet ? o.meet : B.squads[o.id].c; seg(q.c, p, [.1, .05, .03], [.9, .3, .12], 1.2); if (o.meet) { ring(p, 16, [.9, .3, .12], 18, 1.6); seg(p, B.squads[o.id].c, [.5, .16, .06], [.5, .16, .06], 1); } } else if (o.type === 'defend') ring(o.p, TYPES[q.type].range, [.1, .2, .3], 48, 1.2); }
  if (aim !== null && B.squads[aim].ships.length) { const e = B.squads[aim], w = B.prey(e).c, n = 22; for (let k = 0; k < n; k += 2) seg(V().lerpVectors(e.c, w, k / n), V().lerpVectors(e.c, w, (k + .9) / n), [1.1, .36, .12], [.4, .13, .05], 1.6); }
  for (const s of B.ships) if (s.digging) { const p = { x: s.rock.x + Math.sin(now * 3 + s.id) * 5, y: s.rock.y - 6, z: s.rock.z + Math.cos(now * 2.3) * 5 }; seg(at(s), p, [.5, .9, 1.3], [1.2, 1.6, 2], 1.6); flare(p, 16, [.7, .8, .9]); if (Math.random() < .3) puff(p.x, p.y, p.z, rn(14), rn(14), rn(14), 2.2, .7, 1.3, 1, .7); }
  { const f = B.forecast(); if (f) { const k = .55 + .25 * Math.sin(now * 2.4), c = [k, k * .82, k * .5]; ring(f.at, 64, c, 32, 1.6); for (let i = 0; i < 3; i++) { const a = now * .3 + i * 2.094, p = [0, 1.571, 3.142, 4.712].map(q => ({ x: f.at.x + Math.cos(a) * (30 + Math.cos(q) * 15), y: f.at.y + Math.sin(q) * 15, z: f.at.z + Math.sin(a) * (30 + Math.cos(q) * 15) })); p.forEach((v, n) => seg(v, p[(n + 1) % 4], c, c, 1.6)); } } }
  if (place || wide) { const y = place ? place.base : 165, c = place ? place.from : V(380, 0, -260), g = [.05, .085, .11]; for (let r = 150; r <= (wide ? 900 : 600); r += 150) ring({ x: c.x, y, z: c.z }, r, g, 48, 1); ring({ x: STORM.x, y: STORM.y, z: STORM.z }, STORM.a, [.55, .33, .1], 56, 1.6);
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
  tag(BEACON, 'Forecaster', '#ffe6bd', 190, { hp: 1 });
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
  const e = B.squads[aim], who = fighting(), w = B.prey(e); $('tName').textContent = `${e.name}, ${e.ships.length} ${e.ships.length > 1 ? 'ships' : 'ship'}`; $('tInfo').textContent = `${e.sentry ? 'Waiting' : `After ${w.name}`}. Best against it: ${BEST[e.type]}.`; $('tWho').textContent = who.length ? `Order for ${who.map(i => B.squads[i].name).join(', ')}` : 'Tap your squads below to choose who goes.'; for (const b of $('orders').children) b.disabled = !who.length;
}
function panel(dt) {
  if ((uiT -= dt) > 0) return; uiT = .15; const b = !!mine().length; contacts(); dockTop = $('dock').getBoundingClientRect().top; $('gText').textContent = B.lit ? `Forecaster waking, ${Math.round(B.light * 100)}%` : B.light ? `Out of range, ${Math.round(B.light * 100)}%` : `Bring Evermore to the Forecaster, ${Math.max(0, Math.round(dist(B.flag, BEACON) - BEACON.zone))}`; $('gBar').style.width = B.light * 100 + '%'; $('gOre').textContent = `Ore ${Math.round(B.ore)}${B.ore >= BUILD.dart.cost ? ', build' : ''}`; { const only = sel.size === 1 && sel.has(4), haul = sel.size === 1 && sel.has(5), j = B.queue[0]; $('make').hidden = !only || act() || aim !== null; if (only) for (const b of $('make').children) { const t = b.dataset.b, d = BUILD[t]; b.disabled = B.ore < d.cost || B.room(t) < 1; b.querySelector('small').textContent = j?.type === t ? `${Math.ceil(j.t)} s` : `${d.cost} ore`; } $('bGuard').textContent = haul ? 'Mine' : 'Guard'; $('bGuard').hidden = only; }
  for (const c of document.querySelectorAll('#cards .card')) { if (c.dataset.q === 'all') { c.setAttribute('aria-pressed', false); continue; } const i = +c.dataset.q, q = B.squads[i]; let h = 0; q.ships.forEach(s => h += s.hp / s.max); c.setAttribute('aria-pressed', sel.has(i)); c.classList.toggle('gone', !q.ships.length); c.querySelector('i').style.width = h / q.size0 * 100 + '%'; c.querySelector('em').textContent = q.ships.length ? WORD(q.order) : 'Lost'; if (!q.ships.length) sel.delete(i); }
  $('acts').hidden = !b || act() || aim !== null; $('bHold').hidden = sel.size === 1 && sel.has(5); $('coach').hidden = coach < 0 || aim !== null; $('bLeg').setAttribute('aria-pressed', chain); $('bLeg').disabled = !mine().some(i => B.squads[i].order.type === 'move'); $('bGuard').disabled = sel.size === 1 && sel.has(4); $('bMap').setAttribute('aria-pressed', wide);
}
function camera(dt) {
  if (mode === 'play' && C.follow !== null) { const p = C.follow === 'sel' ? (mine().length ? centre() : null) : B.squads[C.follow].ships.length ? B.squads[C.follow].c : null; if (p) C.g.set(p.x, p.y, p.z); }
  if (!F.size) { C.yaw += C.vy; C.pitch = clamp(C.pitch + C.vp, -1.4, 1.45); const f = Math.exp(-dt * 5); C.vy *= f; C.vp *= f; }
  const k = 1 - Math.exp(-dt * 5); C.t.lerp(C.g, k); C.d += (C.gd - C.d) * k; if (C.gp !== null) { C.pitch += (C.gp - C.pitch) * k; if (Math.abs(C.gp - C.pitch) < .01) C.gp = null; }
  const c = Math.cos(C.pitch); cam.position.set(C.t.x + Math.sin(C.yaw) * c * C.d, C.t.y + Math.sin(C.pitch) * C.d, C.t.z + Math.cos(C.yaw) * c * C.d); cam.up.set(0, 1, 0); cam.lookAt(C.t); cam.setViewOffset(S.W, S.H, 0, S.H * (mode === 'play' ? .02 : W() ? .2 : .1), S.W, S.H); cam.updateMatrixWorld();
}
let prev = 0, slowN = 0, fpsT = 0, fpsN = 0;
export function frame(ms) {
  const real = Math.min(.1, (ms - prev) / 1000 || .016); prev = ms; now += real; let dt = 0;
  if (mode === 'play' || (mode === 'fin' && true)) {
    dt = real * speed * (speed && act() ? .15 : speed && aim !== null ? .25 : 1); acc += dt; let n = 0; if (mode === 'play') while (acc >= DT && n++ < 10 && mode === 'play') { B.step(); acc -= DT; events(); } else acc = 0; st.frames++; st.ft += real;
    if (place?.done && (place.ttl -= real) < 0) endPlace();
    if (radioT > 0 ? (radioT -= real) <= 0 : radio.length) { if (radio.length) { const [w, t] = radio.shift(); $('rW').textContent = w; $('rT').textContent = t; $('radio').hidden = false; radioT = 2.6 + t.length * .045; } else $('radio').hidden = true; }
    if (B.over === 'lost' && mode === 'play') { overT += real; if (overT > 3) { overT = 0; finish(); } }
  } else { if (mode === 'start') { C.yaw += calm ? 0 : real * .035; dt = real; for (const s of B.ships) { s.px = s.x; s.py = s.y; s.pz = s.z; } } acc = 0; }
  if (mode === 'fin') { overT += real; if (ending === 'open') { fire = Math.min(1, overT / 2.2); if (overT > 1.6 && B.alive(1).length) { for (const s of B.ships) if (s.side) { boom(s); s.hp = 0; } B.bury(); B.events.length = 0; } C.g.set(BEACON.x, BEACON.y, BEACON.z); C.follow = null; C.gd = 760; } if (overT > (ending === 'open' ? 5 : 1.2)) finish(); }
  fx.fl.value = fire && mode === 'fin' ? Math.max(0, .9 - Math.abs(overT - 1.7) * 1.3) : 0;
  camera(real); light(C.t, C.d); const a = mode === 'play' ? clamp(acc / DT, 0, 1) : 1; ships(B, a, dt, now); lamp(B.light, B.lit, now, mode === 'start' ? 0 : fire); if (mode === 'play') guides(dt); effects(dt, C.t); render(now); overlay(real); if (mode === 'play') panel(real);
  fpsT += real; fpsN++; if (fpsT > 2.5) { const f = fpsN / fpsT; fpsT = fpsN = 0; if (f < 50 && S.ratio > .5 && ++slowN > 1) { S.ratio = Math.max(.5, S.ratio - .15); resize(); } else if (f >= 50) slowN = 0; }
}
function lv() { document.querySelectorAll('#lv button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === level)); }
$('lv').onclick = e => { const b = e.target.closest('button'); if (b) { level = b.dataset.l; store.set('level', level); lv(); } }; lv();
function title() { mode = 'start'; $('brief').hidden = true; ending = ''; fire = 0; B = new Battle(); drop(); $('end').hidden = true; $('start').hidden = false; C.g.set(10, 5, 0); C.gd = W() ? 330 : 300; C.pitch = .22; C.yaw = -.95; C.follow = null; } title(); C.t.copy(C.g); C.d = C.gd;
$('bStart').onclick = () => { sound(); AC?.resume(); $('start').hidden = true; $('brief').hidden = false; };
function pv() { document.querySelectorAll('#prep button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === prep)); } pv(); $('prep').onclick = e => { const b = e.target.closest('button'); if (b) { prep = b.dataset.p; store.set('prep', prep); pv(); } }; $('bGo').onclick = () => { click(); begin(); }; $('bAgain').onclick = title; $('bStart').disabled = false; $('bStart').textContent = 'See the forecast';
window.__lf = { frame, get B() { return B; }, C, get sel() { return sel; }, get place() { return place; }, get st() { return st; }, get mode() { return mode; }, screen, info: R.info, manual: false };
const loop = t => { if (!window.__lf.manual) frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
