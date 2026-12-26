// The one thing to do in each room. down() returns true only when the finger is on the object itself; anywhere else still looks around.
import { U, THREE, scene, setMover, raw, loadedArea } from './world.js?v=12262330';
import * as G from './glsl.js?v=12262330';
import { S } from './tour.js?v=12262330';
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), hit = V(), plane = new THREE.Plane(), UP = V(0, 1, 0), m = new THREE.Matrix4(), m2 = new THREE.Matrix4();
const flat = (ray, h) => { plane.set(UP, -h); return ray.intersectPlane(plane, hit); };
// boxes are given in plan metres: x0, y0, z0, x1, y1, z1
const box = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(V(x0, z0, -y1), V(x1, z1, -y0)), touch = (ray, b) => ray.intersectBox(b, hit);
const tried = k => S.tried.add(k);

/* 1 garden: the blades lean away from the finger and spring back */
let bi = 0; const inBed = p => p.z > 8.6 && p.z < 12.6 && ((p.x > -.6 && p.x < 9) || (p.x < -3.2 && p.x > -12));
const grass = {
  down(p, ray) { const q = flat(ray, .75); if (!q || !inBed(q)) return false; p.g = q.clone(); p.v = 0; this.push(q, .2); return true; },
  push(q, vx) { U.uBrush.value[bi = (bi + 1) % 4].set(q.x, q.z, clamp(vx, -1, 1), 1); tried('grass'); },
  move(p, ray) { const q = flat(ray, .75); if (!q || q.distanceTo(U.uCam.value) > 14) return; p.v = p.v * .6 + (q.x - p.g.x) * 5; if (q.distanceTo(p.g) > .3) { this.push(q, p.v); p.g.copy(q); } else { const v = U.uBrush.value[bi]; v.x = q.x; v.y = q.z; v.z = clamp(p.v, -1, 1); v.w = 1; } },
  up() { }, update(dt) { let on = false; for (const v of U.uBrush.value) if (v.w > .002) { v.w *= Math.exp(-dt * 1.5); on = true; } else v.w = 0; return on; }, reset() { for (const v of U.uBrush.value) v.w = 0; }
};

/* 2 lobby: hold the desk and a warm light comes through under the finger */
const deskBox = box(11.9, 8.4, 0, 16.2, 9.45, 1.12); let deskOn = 0;
const desk = {
  down(p, ray) { if (!touch(ray, deskBox)) return false; U.uTouch.value.set(hit.x, hit.y, hit.z, U.uTouch.value.w); deskOn = 1; tried('desk'); return true; },
  move(p, ray) { if (touch(ray, deskBox)) { const t = U.uTouch.value; t.x += (hit.x - t.x) * .35; t.y += (hit.y - t.y) * .35; t.z += (hit.z - t.z) * .35; } }, up() { deskOn = 0; }, busy: () => deskOn,
  update(dt) { const t = U.uTouch.value, g = deskOn; if (Math.abs(t.w - g) < .003) { t.w = g; return deskOn > 0; } t.w += (g - t.w) * (1 - Math.exp(-dt * (deskOn ? 2.2 : .9))); return true; }, reset() { deskOn = 0; U.uTouch.value.w = 0; }
};

/* 3 workshop: drag the bench up, it comes apart, let go and it settles */
const tableBox = box(10.9, 12.55, 0, 17.1, 14.25, .95); let lift = 0, liftV = 0, liftTo = 0, liftOn = false, liftSet = 0;
const table = {
  down(p, ray) { if (!touch(ray, tableBox)) return false; p.l = lift; liftOn = true; tried('table'); return true; },
  move(p) { liftTo = clamp(p.l + (p.y0 - p.y) / (innerHeight * .26)); }, up() { liftOn = false; liftTo = 0; }, busy: () => liftOn,
  update(dt) { const k = liftOn ? 60 : 34, d = liftOn ? 14 : 7.5; for (let i = 0; i < 2; i++) { liftV += ((liftTo - lift) * k - liftV * d) * dt / 2; lift += liftV * dt / 2; } if (lift < 0) { lift = 0; liftV *= -.25; } if (Math.abs(lift - liftSet) < .0004) return liftOn; liftSet = lift; setMover('lift_top', m.makeTranslation(0, .92 * lift, 0)); setMover('lift_box', m.makeTranslation(0, .46 * lift, 0)); setMover('lift_leg', m.makeTranslation(0, .12 * lift, 0)); return true; },
  reset() { liftOn = false; liftTo = lift = liftV = 0; }
};

/* 4 studio: a sheet with the outline of the building; the finger draws in ink */
const C = [[19.215, 24.731], [19.862, 24.084], [20.508, 24.731], [19.862, 25.378]], H = 6.768, PX = 768; let sheet, ink, tex;
const at = (u, v) => [C[0][0] + (C[1][0] - C[0][0]) * u + (C[3][0] - C[0][0]) * v, C[0][1] + (C[1][1] - C[0][1]) * u + (C[3][1] - C[0][1]) * v];
function paper() {
  const c = document.createElement('canvas'); c.width = c.height = PX; ink = c.getContext('2d'); clean(); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4;
  const g = new THREE.BufferGeometry(), P = [], e = .06; for (const [u, v] of [[e, e], [1 - e, e], [1 - e, 1 - e], [e, e], [1 - e, 1 - e], [e, 1 - e]]) { const q = at(u, v); P.push(q[0], H, -q[1]); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
  sheet = new THREE.Mesh(g, raw(G.paperVS, G.paperFS, { uMap: { value: tex }, uLitD: { value: V(.62, .60, .57) }, uLitE: { value: V(.80, .60, .42) } }, { side: THREE.DoubleSide })); sheet.matrixAutoUpdate = sheet.matrixWorldAutoUpdate = false; sheet.renderOrder = 0; sheet.userData.inside = 1; scene.add(sheet);
}
function clean() { // walls of the real plan, in pale blue, as a base to draw on
  const g = ink, k = PX / 100, X = x => (x + 52) * k, Y = y => (y + 45) * k; g.fillStyle = '#f7f3e9'; g.fillRect(0, 0, PX, PX); g.strokeStyle = '#9db7d8'; g.lineWidth = 2.2; g.lineJoin = 'miter';
  for (const [a, b, c, d] of [[8.85, 4.2, 35.1, 19.05], [8.85, 10.8, 20.75, 27.45], [20.75, 19.05, 40.85, 23.5], [35.1, 4.2, 40.85, 15.7], [-20.85, 4.3, -6.15, 19.45], [-27.85, 19.7, -20.85, 28.05], [-37.5, 23.4, -30.4, 31.8], [-47.2, 26.7, -40.1, 35.1], [1.9, 14, 8.7, 27.3]]) g.strokeRect(X(a), Y(b), (c - a) * k, (d - b) * k);
  g.lineWidth = 1; for (let y = 14.4; y < 27; y += .85) { g.beginPath(); g.moveTo(X(1.9), Y(y)); g.lineTo(X(8.7), Y(y)); g.stroke(); } g.beginPath(); g.moveTo(X(-50), Y(32)); g.lineTo(X(46), Y(32)); g.stroke(); g.strokeStyle = '#223358'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 5; if (tex) tex.needsUpdate = true;
}
const uv = (ray) => { const q = flat(ray, H); if (!q) return null; const x = q.x - C[0][0], y = -q.z - C[0][1], a = [C[1][0] - C[0][0], C[1][1] - C[0][1]], b = [C[3][0] - C[0][0], C[3][1] - C[0][1]], L = a[0] * a[0] + a[1] * a[1], u = ((x * a[0] + y * a[1]) / L - .06) / .88, v = ((x * b[0] + y * b[1]) / L - .06) / .88; return [u, v]; };
const draw = {
  down(p, ray) { const q = uv(ray); if (!q || q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1) return false; p.q = q; p.busy = 1; draw.on = true; return true; },
  move(p, ray) { const q = uv(ray); if (!q) return; ink.beginPath(); ink.moveTo(p.q[0] * PX, (1 - p.q[1]) * PX); ink.lineTo(q[0] * PX, (1 - q[1]) * PX); ink.stroke(); p.q = q; tex.needsUpdate = true; tried('draw'); },
  up() { draw.on = false; }, busy: () => draw.on, update() { if (!sheet && loadedArea('studio')) paper(); return draw.on; }, reset() { if (ink) clean(); }
};

/* 5 café: two fingers apart turn the slats towards the sun */
let open = 0, openTo = 0; const dist = P => { const a = [...P.values()]; return a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0; }, mouse = matchMedia('(pointer:fine)').matches;
const pergola = {
  down(p, ray, P) { if (P.size === 2) { for (const q of P.values()) { q.use = 'pergola'; q.d = dist(P); q.o = openTo; } return true; } if (mouse && ray.direction.y > .02) { p.o = openTo; return true; } return false; },
  move(p, ray, dx, dy, P) { if (P.size > 1 && p.d) openTo = clamp(p.o + (dist(P) - p.d) / (Math.min(innerWidth, innerHeight) * .42)); else if (mouse) openTo = clamp(p.o + Math.hypot(p.x - p.x0, p.y - p.y0) / (innerHeight * .3) * (p.o > .9 ? -1 : 1)); if (openTo > .25) tried('pergola'); },
  up(p, P) { for (const q of P.values()) if (q.use === 'pergola') { q.use = 'none'; } }, busy: () => Math.abs(openTo - open) > .02,
  update(dt) { if (Math.abs(openTo - open) < .0008) return false; open += (openTo - open) * (1 - Math.exp(-dt * 3)); U.uSlat.value.z = open; U.shadowDirty(); return true; }, reset() { openTo = 0; }
};

/* 6 river: rings spread from the finger */
let ri = 0; const isWater = q => -q.z > 31.9 && -q.z < 90 && q.x > -60 && q.x < 60;
const water = {
  drop(q) { U.uRip.value[ri = (ri + 1) % 8].set(q.x, q.z, 0, 1); tried('water'); },
  down(p, ray) { const q = flat(ray, -1); if (!q || !isWater(q)) return false; p.g = q.clone(); this.drop(q); return true; }, move(p, ray) { const q = flat(ray, -1); if (q && isWater(q) && q.distanceTo(p.g) > .55 + q.distanceTo(U.uCam.value) * .04) { p.g.copy(q); this.drop(q); } }, up() { },
  update(dt) { let on = false; for (const r of U.uRip.value) if (r.w > 0) { r.z += dt; if (r.z > 6) r.w = 0; on = true; } return on; }, reset() { for (const r of U.uRip.value) r.w = 0; }
};

/* 7 exhibition: turn the hanging pieces, their shadow turns on the floor */
const hangBox = box(-15.9, 10.2, .7, -11.4, 14.2, 5.7), HX = -13.6, HZ = -12.2; let ang = 0, angV = 0, angSet = 0, held = false;
const spin = {
  down(p, ray) { if (!touch(ray, hangBox)) return false; held = true; angV = 0; tried('spin'); return true; }, move(p, ray, dx) { const a = dx / innerWidth * 3.4; ang += a; angV = angV * .7 + a * 60 * .3; }, up() { held = false; }, busy: () => held,
  update(dt) { if (!held) { ang += angV * dt; angV *= Math.exp(-dt * .75); if (Math.abs(angV) < .004) angV = 0; } U.uCast.value += ((held || Math.abs(angV) > .05 ? .5 : .3) - U.uCast.value) * Math.min(1, dt * 3); if (ang === angSet) return held; angSet = ang; m.makeTranslation(HX, 0, HZ).multiply(m2.makeRotationY(ang)).multiply(m2.makeTranslation(-HX, 0, -HZ)); setMover('hang', m, false); setMover('hang_metal', m, false); return true; }, reset() { ang = angV = 0; }
};

/* 8 loft: slide up and the treads light one after another */
const stairBox = box(-23.35, 22.0, 0, -20.95, 24.4, 3.2); let st = 0, stTo = 0, stOn = false;
const steps = {
  down(p, ray) { if (!touch(ray, stairBox)) return false; p.s = stTo; stOn = true; tried('steps'); return true; }, move(p) { stTo = clamp(p.s + (p.y0 - p.y) / (innerHeight * .4) * 18, 0, 18); }, up() { stOn = false; }, busy: () => stOn,
  update(dt) { if (Math.abs(stTo - st) < .01) return stOn; st += clamp(stTo - st, -dt * 14, dt * 14); U.uStep.value = st; return true; }, reset() { stTo = 0; }
};
export const acts = { grass, desk, table, draw, pergola, water, spin, steps };
export const resetActs = () => { for (const k in acts) acts[k].reset(); };
