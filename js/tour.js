// The visitor's side: walking, looking around, captions, loading order, evening.
import * as W from './world.js?v=12262330';
import { rooms, pose, roomAt, TOTAL, EYE, KEY as PATH } from './walk.js?v=12262330';
import { acts, resetActs } from './acts.js?v=12262330';
import * as O from './open.js?v=12262330';
import * as B from './map.js?v=12262330';
const { THREE, U, camera, renderer, stat } = W;
const $ = id => document.getElementById(id), clamp = (x, a, b) => Math.min(Math.max(x, a), b), sst = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches && !/[?&]motion/.test(location.search);
if (!calm) document.documentElement.classList.add('motion');
export const S = { T: 0, rate: 0, want: 0, yaw: 0, pit: 0, looked: 0, t: 0, mode: 'start', glide: null, eve: 0, eveTo: 0, room: -1, idle: 0, tried: new Set(), scale: 1, awake: 30, auto: false, hold: 0, endT: 0 };
const wake = (n = 20) => { S.awake = Math.max(S.awake, n); };

/* ---- exposure: the eye gets used to each room ---- */
const EXPO = { garden: [.80, 2.3], lobby: [1.12, 1.35], studio: [1.1, 1.25], cafe: [.88, 1.7], river: [.80, 2.1], exhibition: [1.75, 1.9], loft: [1.7, 1.8] };
const COOL = { garden: 0, lobby: .85, studio: .55, cafe: 0, river: 0, exhibition: .7, loft: .7 };   // inside, warm lamps read as white, the way an eye sees them
function expoAt(T) { const i = roomAt(T), r = rooms[i], e = EXPO[r.id], lt = T - r.start; let a = e; if (i && lt < 3.2) { const p = EXPO[rooms[i - 1].id], k = sst(.5 + lt / 6.4); a = [p[0] + (e[0] - p[0]) * k, p[1] + (e[1] - p[1]) * k]; } const n = rooms[i + 1]; if (n) { const l = n.start - T; if (l < 3.2) { const q = EXPO[n.id], k = sst(.5 - l / 6.4); a = [e[0] + (q[0] - e[0]) * k, e[1] + (q[1] - e[1]) * k]; } } return a[0] + (a[1] - a[0]) * S.eve; }

export function white(T) { const i = roomAt(T), r = rooms[i], lt = T - r.start, n = rooms[i + 1]; let k = COOL[r.id]; if (i && lt < 3.2) { const p = COOL[rooms[i - 1].id]; k = p + (k - p) * sst(.5 + lt / 6.4); } if (n && n.start - T < 3.2) k += (COOL[n.id] - k) * sst(.5 - (n.start - T) / 6.4); k *= 1 + .9 * S.eve; U.uWB.value.set(1 - .085 * k, 1, 1 + .17 * k); }

/* ---- the walk goes by itself: slower where there is something to touch, waiting while a finger is on the screen ---- */
const did = new Set();
function cruise(dt) {
  if (!S.auto) return 0; if (P.size) { S.endT = 0; return 0; } if (S.hold > 0) { S.hold -= dt; return 0; }
  const a = actNow(); return a && !did.has(a.kind) ? .5 : 1;
}
export function setAuto(on) { S.auto = on; if (on) S.hold = 0; const b = $('walk'); b.classList.toggle('go', on); b.setAttribute('aria-label', on ? 'Pause' : 'Walk'); if (on) $('hint').classList.remove('on'); keepScreen(on); wake(); }
let lock = null, lockOn = false; async function keepScreen(on) { lockOn = on; try { if (on && !lock && navigator.wakeLock && !document.hidden) { const l = await navigator.wakeLock.request('screen'); if (!lockOn) { l.release(); return; } lock = l; l.addEventListener('release', () => { lock = null; }); } else if (!on && lock) { lock.release(); lock = null; } } catch (e) { /* not offered here: the phone follows its own setting */ } }
/** one tap back: to the stop before this one, also in the room before */
function stepBack() { const all = rooms.flatMap(r => r.stops.map(s => r.start + s[0])), b = all.filter(x => x < S.T - 2.5).pop() ?? 0; if (loaded(roomAt(b))) glide(b); else jump(b, false); }

/* ---- things that move as you pass ---- */
const bays = new Float32Array(64), swing = {}, seen = {};
function doorPivots(names) {
  if (!names.every(n => W.movers[n])) return null; const b = names.map(n => W.movers[n].box), all = b[0].clone(); b.forEach(q => all.union(q)); const alongX = all.max.x - all.min.x > all.max.z - all.min.z, ax = alongX ? 'x' : 'z', mid = (all.min[ax] + all.max[ax]) / 2;
  return b.map(q => { const c = (q.min[ax] + q.max[ax]) / 2, low = names.length === 1 ? true : c < mid; const e = low ? q.min[ax] : q.max[ax], o = alongX ? (q.min.z + q.max.z) / 2 : (q.min.x + q.max.x) / 2; return { x: alongX ? e : o, z: alongX ? o : e, s: low ? 1 : -1, w: q.max[ax] - q.min[ax], ax }; });
}
export function moveParts(T) {
  bays.fill(0); for (const r of rooms) for (const m of r.moves) {
    const lt = T - r.start;
    if (m.part === 'steps') { U.uStepH.value = lt < 0 ? 99 : 6.4 - 7 * sst((lt - m.from) / (m.to - m.from)); continue; }
    if (m.part === 'bays') for (let i = m.first; i <= m.last; i++) bays[i] = sst((lt - m.from - (i - m.first) * m.each) / m.take);
    else { const k = sst((lt - m.from) / (m.to - m.from)), id = r.id + m.doors[0]; if (seen[id] === k) continue; const piv = swing[id] || (swing[id] = doorPivots(m.doors)); if (!piv) continue; seen[id] = k;
      if (m.part === 'swing') m.doors.forEach((d, i) => W.turnMover(d, piv[i].x, piv[i].z, piv[i].s * (m.turn || 1) * m.deg * Math.PI / 180 * k));
      else { const n = m.doors.length, w = piv[0].w - .06, dir = m.dir || 1; m.doors.forEach((d, i) => { const s = dir * w * (dir > 0 ? n - 1 - i : i) * k; W.slideMover(d, piv[i].ax === 'x' ? s : 0, 0, piv[i].ax === 'z' ? s : 0); }); } }
  } W.setLeaves(bays);
}

/* ---- loading: first the garden and lobby, then up to two rooms ahead ---- */
const ready = new Set(), envJobs = []; let busy = false;
const loaded = i => rooms[i].areas.every(a => ready.has(a));
async function pump() { if (busy) return; busy = true; try { for (;;) { const i = Math.max(0, S.room); let a = null; for (let k = i; k < Math.min(rooms.length, i + 3) && !a; k++) a = rooms[k].areas.find(n => !ready.has(n)); if (!a) break; await W.loadArea(a); ready.add(a); wake(60); queueEnv(); } } finally { busy = false; } }
function queueEnv() { for (const r of rooms) if (r.env && loaded(rooms.indexOf(r)) && !W.envState(r.id) && !envJobs.some(j => j.id === r.id)) envJobs.push({ id: r.id, r }); }
function envStep() { const j = envJobs[0]; if (!j) return false; if (!j.g) j.g = W.captureEnv(j.id, j.r.env.at, j.r.env.box); if (j.g.next().done) { envJobs.shift(); if (rooms[S.room]?.id === j.id) W.useEnv(j.id); } return true; }

/* ---- captions, dots, sign ---- */
const ui = {}; const put = (k, v, f) => { if (ui[k] !== v) { ui[k] = v; f(v); } };
function enterRoom(i) {
  S.room = i; const r = rooms[i]; W.mark(r.name); $('num').textContent = String(i + 1).padStart(2, '0') + ' of ' + String(rooms.length).padStart(2, '0'); $('room').textContent = r.name; W.useEnv(r.id); pump();
  $('dots').replaceChildren(...r.stops.map(([t, name]) => { const b = document.createElement('button'); b.setAttribute('aria-label', name); b.onclick = () => glide(r.start + t); return b; }));
}
export function glide(T1) { const d = Math.abs(T1 - S.T); S.hold = 2.6; S.endT = 0; did.clear(); if (d < .05) return; S.want = 0; S.rate = 0; S.glide = { a: S.T, b: T1, t: 0, d: clamp(d / 3.6, 1.1, 11) }; wake(); }
const ICON = { swipe: '<path d="M3 8h14M13.500 4.500 17 8l-3.500 3.500M21 16H7M10.500 12.500 7 16l3.500 3.500"/>', hold: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>', up: '<path d="M12 20V4M6 10l6-6 6 6"/>', draw: '<path d="M4 18c3-9 5-9 7-4s4 3 9-8"/>', spread: '<path d="M10 14l-6 6M4 15v5h5M14 10l6-6M20 9V4h-5"/>', turn: '<path d="M20 12a8 8 0 1 1-3-6.200M20 3v5h-5"/>' };
const GEST = { grass: 'swipe', desk: 'hold', table: 'up', draw: 'draw', pergola: 'spread', water: 'hold', spin: 'turn', steps: 'up' };
function interfaceAt(T) {
  const r = rooms[S.room], lt = T - r.start; put('say', (r.say.find(s => lt >= s[0] && lt < s[1]) || [])[2] || '', v => $('say').textContent = v);
  let k = 0; r.stops.forEach((s, i) => { if (lt >= s[0] - 1.6) k = i; }); put('dot', S.room + ':' + k, () => [...$('dots').children].forEach((b, i) => b.classList.toggle('on', i === k)));
  const a = r.act, on = a && lt > a.from && lt < a.to && !S.glide && S.mode === 'walk' && acts[a.kind]; put('sign', on ? a.kind : '', v => { if (v) { $('sign').firstChild.innerHTML = '<svg viewBox="0 0 24 24">' + ICON[GEST[v]] + '</svg>'; $('sign').lastChild.textContent = matchMedia('(pointer:fine)').matches && a.kind === 'pergola' ? 'Drag to open the shade' : a.sign; } $('sign').classList.toggle('on', !!v); });
  put('fin', T > TOTAL - .4 && S.mode === 'walk', v => $('fin').hidden = !v);
}
export const actNow = () => { const r = rooms[S.room]; if (!r?.act || S.mode !== 'walk') return null; const lt = S.T - r.start; return lt > r.act.from - .3 && lt < r.act.to + .3 && acts[r.act.kind] ? r.act : null; };

/* ---- fingers ---- */
const cv = W.canvas, P = new Map(); let look = null;
const setWant = v => { S.want = v; if (v) { S.glide = null; S.endT = 0; $('hint').classList.remove('on'); } $('back').classList.toggle('on', v < 0); wake(); };
export function ray(e) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(e.x / innerWidth * 2 - 1, 1 - e.y / innerHeight * 2), camera); return r.ray; }
cv.addEventListener('pointerdown', e => {
  if (S.mode !== 'walk') return; cv.setPointerCapture?.(e.pointerId); const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), use: 'look' }; P.set(e.pointerId, p); wake(); const a = actNow();
  if (a && acts[a.kind].down(p, ray(p), P)) { p.use = a.kind; S.glide = null; return; }
  if (P.size > 1) return; look = p; S.glide = null; $('hint').classList.remove('on');
});
cv.addEventListener('pointermove', e => {
  const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; wake();
  if (p.use !== 'look') { acts[p.use]?.move(p, ray(p), dx, dy, P); return; }
  if (p !== look) return; const k = camera.fov / 180 * Math.PI / innerHeight * 1.15; S.yaw = clamp(S.yaw + dx * k * (1 - Math.max(0, Math.sign(dx) * S.yaw / 1.45) ** 3), -1.45, 1.45); S.pit = clamp(S.pit + dy * k, -.62, .62); S.looked = 0;
});
const release = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); if (p.use !== 'look') { acts[p.use]?.up(p, P); if (S.tried.has(p.use)) did.add(p.use); S.hold = 1.8; return; } if (p === look) { look = null; S.hold = Math.hypot(p.x - p.x0, p.y - p.y0) < 8 ? .5 : 1.3; } };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, release);
$('walk').onclick = () => { if (S.mode === 'walk') setAuto(!S.auto); };
{ const b = $('back'); let t0 = 0, timer = 0; b.addEventListener('pointerdown', e => { e.preventDefault(); if (S.mode !== 'walk') return; b.setPointerCapture(e.pointerId); t0 = performance.now(); timer = setTimeout(() => setWant(-1), 260); });
  b.addEventListener('pointerup', () => { if (t0 && performance.now() - t0 < 260) { clearTimeout(timer); stepBack(); } t0 = 0; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { clearTimeout(timer); if (S.want < 0) { setWant(0); S.hold = 2; } }); b.addEventListener('click', e => { if (!e.detail && S.mode === 'walk') stepBack(); }); }
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
const KEY = { ArrowUp: 1, KeyW: 1, ArrowDown: -1, KeyS: -1 }; addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && S.mode === 'walk' && e.target === document.body) { e.preventDefault(); setAuto(!S.auto); } }); addEventListener('keydown', e => { if (KEY[e.code] && S.mode === 'walk' && !e.repeat) { setWant(KEY[e.code]); if (e.target === document.body) e.preventDefault(); } }); addEventListener('keyup', e => { if (KEY[e.code] && S.want === KEY[e.code]) setWant(0); }); addEventListener('blur', () => { setWant(0); });
document.addEventListener('visibilitychange', () => { last = 0; if (document.hidden) setWant(0); else { wake(60); if (S.auto && S.mode === 'walk') keepScreen(true); } });
export function setEvening(on) { S.eveTo = on ? 1 : 0; $('eve').setAttribute('aria-pressed', on); $('eve').setAttribute('aria-label', on ? 'Daylight' : 'Evening'); wake(); }
$('eve').onclick = () => setEvening(!S.eveTo);

/* ---- opening, ending, jumping: everything passes through one clean state ---- */
const show = m => { S.mode = m; document.body.className = m === 'walk' ? '' : m; $('sign').classList.remove('on'); ui.sign = ''; wake(60); };
function toWalk(T) { O.whole(); S.T = T; S.rate = S.want = S.yaw = S.pit = 0; S.glide = null; look = null; P.clear(); did.clear(); S.hold = 1.2; S.endT = 0; $('wait').classList.remove('on'); $('map').setAttribute('aria-pressed', 'false'); for (const k of ['say', 'dot', 'fin']) delete ui[k]; show('walk'); enterRoom(roomAt(T)); place(T); }
let veilT = 0; function through(fn) { const v = $('veil'); v.classList.add('on'); clearTimeout(veilT); veilT = setTimeout(async () => { await fn(); wake(60); requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('on'))); }, calm ? 40 : 360); }
async function need(i) { if (loaded(i)) return; $('wait').classList.add('on'); await Promise.all(rooms[i].areas.map(a => W.loadArea(a).then(() => ready.add(a)))); queueEnv(); envJobs.sort((a, b) => (b.id === rooms[i].id) - (a.id === rooms[i].id)); $('wait').classList.remove('on'); }
export function jump(T, fresh = true) { through(async () => { $('end').hidden = true; if (S.auto) keepScreen(true); if (fresh) resetActs(); await need(roomAt(T)); toWalk(T); }); }
function hint() { $('hint').textContent = S.auto ? 'It walks by itself, touch to look around' : 'Press play to walk, drag to look around'; $('hint').classList.add('on'); setTimeout(() => $('hint').classList.remove('on'), 7000); }
export function begin() { setAuto(!calm); $('start').classList.add('off'); $('qr').style.opacity = 0; if (calm) { through(() => { toWalk(0); hint(); }); return; } S.t = 0; show('open'); W.mark('opening'); }
export function finish() { setEvening(true); setWant(0); const q = pose(S.T, {}); q.yaw -= S.yaw; q.pitch += S.pit; while (q.yaw > Math.PI) q.yaw -= 2 * Math.PI; while (q.yaw < -Math.PI) q.yaw += 2 * Math.PI; if (calm) { through(() => { O.still(); ending(); }); return; } O.startFold(q); S.t = 0; show('fold'); W.mark('ending'); }
function skip() { if (S.mode === 'open') through(() => { if (S.mode === 'open') { toWalk(0); hint(); } }); else if (S.mode === 'fold') through(() => { if (S.mode === 'fold') { O.still(); ending(); } }); }
function ending() {
  show('end'); keepScreen(false); const e = $('end'), li = (r, done) => { const b = document.createElement('button'); b.textContent = done ? r.act.done : r.name; b.onclick = () => { S.eve = S.eveTo = 0; setEvening(false); jump(r.start + Math.max(0, r.act.from - .2)); }; return b; };
  const a = rooms.filter(r => S.tried.has(r.act.kind)), b = rooms.filter(r => !S.tried.has(r.act.kind)); $('tried').replaceChildren(...a.map(r => li(r, 1))); $('left').replaceChildren(...b.map(r => li(r, 0))); $('triedH').textContent = a.length ? 'What you did, tap to go back' : ''; $('leftH').textContent = b.length ? (a.length ? 'Not touched yet' : 'Every room has one thing to touch') : ''; e.hidden = false;
}
$('again').onclick = () => { $('end').hidden = true; resetActs(); S.tried.clear(); setEvening(false); S.eve = 0; S.T = 0; moveParts(0); begin(); };
/* ---- bird's-eye ---- */
let dive = -1; const cap = (a, b, c) => { $('num').textContent = a; $('room').textContent = b; $('say').textContent = c; ui.say = c; };
export function openMap() { if (S.mode === 'map') { through(() => toWalk(S.T)); return; } if (S.mode !== 'walk') return; setWant(0); S.glide = null; through(() => { O.whole(); camera.near = .5; camera.updateProjectionMatrix(); S.t = 0; dive = -1; show('map'); B.mark(S.room); cap('From above', 'Choose a room', ''); $('map').setAttribute('aria-pressed', 'true'); B.at(0); }); }
export function pick(i) { if (S.mode !== 'map' || dive >= 0) return; dive = i; S.d = 0; B.mark(i); wake(90); setTimeout(() => jump(rooms[i].start + (i ? .4 : 0)), calm ? 0 : 420); }
$('map').onclick = openMap; addEventListener('keydown', e => { if (e.code === 'Escape' && S.mode === 'map') openMap(); });
$('fin').onclick = finish; $('skip').onclick = skip; W.canvas.addEventListener('click', skip);

/* ---- one frame ---- */
let last = 0, slow = 0, nf = 0; const ONE = new THREE.Vector3(1, 1, 1), Q = {}, E = new THREE.Euler(0, 0, 0, 'YXZ');
export function place(T, yaw = S.yaw, pit = S.pit) { pose(T, Q); camera.position.set(Q.x, Q.h, -Q.y); E.set(clamp(Q.pitch + pit, -1.3, 1.3), -Q.yaw + yaw, 0); camera.quaternion.setFromEuler(E); camera.updateMatrixWorld(); }
export function step(dt) {
  if (S.mode === 'walk' && S.auto && S.T > TOTAL - .02 && !S.glide && !P.size) { S.endT += dt; wake(); if (S.endT > 6) finish(); }                    // nobody has to find the way out
  if (S.mode === 'walk') {
    if (S.glide) { const g = S.glide; g.t += dt / g.d; const k = clamp(g.t, 0, 1), e = k * k * k * (k * (6 * k - 15) + 10); S.T = g.a + (g.b - g.a) * e; if (k >= 1) S.glide = null; wake(); }
    else { const a = actNow(), hold = a && acts[a.kind].busy?.() ? .25 : 1; const w = S.want || cruise(dt); S.rate += (w * hold - S.rate) * (1 - Math.exp(-dt * (w ? S.want ? 2.6 : 1.7 : 3.8))); if (!w && Math.abs(S.rate) < .004) S.rate = 0; if (S.hold > 0 && S.auto) wake(3); if (S.rate) wake(); let n = clamp(S.T + S.rate * dt, 0, TOTAL); const i = roomAt(n); let stop = false; if (!loaded(i)) { n = Math.min(n, rooms[i].start - .01); stop = w > 0; } $('wait').classList.toggle('on', stop); S.T = n; }
    const i = roomAt(S.T); if (i !== S.room) enterRoom(i);
    if (!look) { S.looked += dt; const back = S.glide ? 2.4 : Math.abs(S.rate) > .15 ? .95 : S.looked > 4 ? .5 : 0; if (back) { const f = Math.exp(-dt * back); if (Math.abs(S.yaw) + Math.abs(S.pit) > .002) { S.yaw *= f; S.pit *= f; wake(); } } }
    place(S.T); interfaceAt(S.T);
  } else if (S.mode === 'open') { S.t += dt; wake(); if (O.openAt(S.t)) { toWalk(0); hint(); } }
  else if (S.mode === 'map') { S.t += dt; if (S.t < 1.8) wake(); if (dive >= 0) S.d += dt / 1.1; B.at(S.t, dive, S.d); }
  else if (S.mode === 'fold') { S.t += dt; wake(); if (O.foldAt(S.t)) ending(); }
  if (S.eve !== S.eveTo) { const d = dt / 2.6; S.eve = S.eveTo > S.eve ? Math.min(S.eveTo, S.eve + d) : Math.max(S.eveTo, S.eve - d); if (S.eve === S.eveTo) for (const r of rooms) if (W.envState(r.id)) envJobs.push({ id: r.id, r }); envJobs.sort((a, b) => (b.id === rooms[S.room]?.id) - (a.id === rooms[S.room]?.id)); wake(); }
  const o = S.mode === 'walk' ? 0 : S.mode === 'fold' ? sst(S.t / 2.6) : 1; U.uEve.value = sst(S.eve); U.uExpo.value = expoAt(S.T) * (1 - o) + expoAt(0) * o; white(S.T); if (o) U.uWB.value.lerp(ONE, o); moveParts(S.T); for (const k in acts) if (acts[k].update?.(dt)) wake();
}
export function see() { if (S.mode === 'walk') { W.showAt(S.T); const r = rooms[S.room], n = rooms[S.room + 1]; W.castFrom([...r.areas, ...(n && n.start - S.T < 5 ? n.areas : [])]); } else { W.showAt('air'); W.castFrom([]); } }
const nearWater = () => S.mode === 'walk' ? camera.position.z < -23.5 || camera.position.z > 24 : S.mode === 'open' ? S.t > 5 : S.mode === 'fold' && S.t < O.FLY;
function frame(now) {
  requestAnimationFrame(frame); if (document.hidden) return; const dt = last ? Math.min((now - last) / 1000, .1) : 1 / 60; if (S.awake <= 0 && ((nf++ & 1) || ((S.mode === 'start' || S.mode === 'end') && !envJobs.length))) return; last = now; S.awake--;
  if (!calm || S.awake > 0) U.uTime.value += dt; step(dt); const job = envStep(); see(); W.draw({ reflect: nearWater() });
  if (S.awake > 0 && !job && dt < .09) { slow = slow * .96 + dt * .04; if (++S.idle > 90) { if (slow > .030 && S.scale > .65) { S.scale -= .12; W.resize(S.scale); S.idle = 0; } else if (!W.LOW && slow < .0175 && S.scale < 1 && S.idle > 600) { S.scale = Math.min(1, S.scale + .12); W.resize(S.scale); S.idle = 0; } } }
}
W.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!W.LIGHT) location.replace(location.pathname + '?light'); else { $('fail').hidden = false; $('fail').textContent = 'This phone ran out of memory. Please close other apps and open the walk again.'; } });       // too much for this phone: once more, drawn lighter
let sized = 0; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(() => { W.resize(S.scale); if (S.mode === 'start' || S.mode === 'end') O.still(); wake(); }, 150); });          // phones are slow to give back an old picture, so ask for a new one only once

/* ---- start ---- */
export const api = { PATH, see, W, S, O, B, openMap, pick, jump, begin, finish, skip, ending, toWalk, white, acts, rooms, TOTAL, pose, place, step, moveParts, glide, setEvening, envJobs, envStep, ready, loaded, enterRoom, expoAt, wake, loadAll: async () => { for (const a of W.index.areas) { await W.loadArea(a.name); ready.add(a.name); } queueEnv(); } };
(async () => {
  if (W.STOPPED) { $('start').classList.add('off'); const f = $('fail'), b = document.createElement('button'); f.hidden = false; f.textContent = 'The walk stopped on this phone (' + W.STOPPED + '). Please close other apps, then try again.'; b.textContent = 'Try again'; b.onclick = () => { location.replace(location.pathname + '?light'); }; f.append(b); return; }
  try {
    W.mark('loading'); W.resize(); await W.init(); await W.loadVis(PATH); S.room = 0; await pumpFirst(); enterRoom(0); O.build(); B.build(pick); place(0); moveParts(0); W.mark('preparing');
    for (const on of [false, true]) { W.setCut(on); await renderer.compileAsync(W.scene, camera); }                    // both sets of shaders are ready before anyone can press Enter
    while (envJobs.length && envStep()); O.whole(); place(0); step(0); W.draw({ reflect: true }); O.openAt(4); W.draw({ reflect: true }); O.still(); step(0); W.draw(); $('qr').style.opacity = 0;
    const b = $('enter'); b.disabled = false; b.firstChild.textContent = 'Enter'; b.onclick = begin; W.mark('ready');    requestAnimationFrame(frame); pump();
  } catch (e) { console.error(e); $('fail').hidden = false; $('fail').textContent = 'The walk could not start on this phone. Please update the browser and try again.'; $('start').classList.add('off'); }
})();
async function pumpFirst() { for (const a of rooms[0].areas) { await W.loadArea(a); ready.add(a); } queueEnv(); }
