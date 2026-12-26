// Music and radio voices. Nothing here belongs to space itself: no weapons, engines or explosions.
const BASE = import.meta.env?.BASE_URL ?? './', LAYERS = ['calm', 'travel', 'pulse', 'battle'];
// loudness of each layer per situation; all layers run in step, so a change is only a slow crossfade
const MOODS = { quiet: [.75, .3, 0, 0], travel: [.5, .95, 0, 0], explore: [1, .12, 0, 0], alert: [.8, 0, .4, 0], fight: [.35, 0, .85, .8], after: [.95, .3, 0, 0] };
let ctx, music, voice, gains = [], mood = 'quiet', index = null, bin = null, on = { music: true, voice: true }, story = null, bark = null, last = {}, cache = new Map(), wanted = null;
export const audio = { get ctx() { return ctx; }, get mood() { return mood; }, get on() { return on; }, playing: () => story };
const get = f => fetch(BASE + 'audio/' + f).then(r => { if (!r.ok) throw Error(f); return r; });
export function configure(o) { on = { ...on, ...o }; if (music) music.gain.setTargetAtTime(on.music ? .5 : 0, ctx.currentTime, .3); if (!on.voice) hush(); }
// must be called from a tap
export function start() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 32000 }); } catch { return; }
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 4; out.connect(ctx.destination); music = ctx.createGain(); music.gain.value = 0; music.connect(out); voice = ctx.createGain(); voice.gain.value = 1.15; voice.connect(out);
  configure({});
  Promise.all(LAYERS.map(n => get(n + '.ogg').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)))).then(bs => { const t = ctx.currentTime + .1; bs.forEach((b, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 64; g.gain.value = 0; s.connect(g).connect(music); s.start(t); gains[i] = g; }); setMood(mood, true); }).catch(() => {});
  Promise.all([get('voice.json').then(r => r.json()), get('voice.bin').then(r => r.arrayBuffer())]).then(([i, b]) => { index = i; bin = b; if (wanted) { const w = wanted; wanted = null; speak(w); } }).catch(() => {});
}
export function setMood(m, force) { if (m === mood && !force) return; const up = m === 'fight' || m === 'alert'; mood = m; if (ctx) gains.forEach((g, i) => g.gain.setTargetAtTime(MOODS[m][i], ctx.currentTime, up ? .9 : 2.8)); }
async function clip(id) { if (!index?.[id] || !bin) return null; if (!cache.has(id)) { const [o, n] = index[id]; cache.set(id, await ctx.decodeAudioData(bin.slice(o, o + n))); if (cache.size > 60) cache.delete(cache.keys().next().value); } return cache.get(id); }
function duck() { if (music) music.gain.setTargetAtTime(on.music ? (story || bark ? .24 : .5) : 0, ctx.currentTime, story || bark ? .12 : .6); }
function play(buf, vol, done) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; g.gain.value = vol; s.connect(g).connect(voice); const p = { s, g }; s.onended = () => done(p); s.start(); return p; }
// a story line; returns at once, `playing()` tells when it has finished
let ticket = 0;
export async function speak(id) { hush(); if (!ctx || !on.voice) return; if (!index) { wanted = id; return; } const mine = ++ticket, b = await clip(id).catch(() => null); if (!b || mine !== ticket) return; story = play(b, 1, p => { if (story === p) { story = null; duck(); } }); duck(); }
export function hush() { ticket++; wanted = null; if (story) { try { story.s.stop(); } catch {} story = null; duck(); } }
export const length = id => index?.[id] && ctx && on.voice ? null : 0;
// a short answer from a pilot; never the same variant twice in a row
export async function answer(who, kind, n) { if (!ctx || !on.voice || !index) return; const k = who + kind; let i = Math.floor(Math.random() * n); if (n > 1 && i === last[k]) i = (i + 1) % n; last[k] = i; const b = await clip(`${who}_${kind}_${i}`).catch(() => null); if (!b) return; if (bark) try { bark.s.stop(); } catch {} if (story) story.g.gain.setTargetAtTime(.3, ctx.currentTime, .05); bark = play(b, 1, p => { if (bark === p) bark = null; story?.g.gain.setTargetAtTime(1, ctx.currentTime, .1); duck(); }); duck(); }
export const sleep = v => { if (ctx) v ? ctx.suspend() : ctx.resume(); };
