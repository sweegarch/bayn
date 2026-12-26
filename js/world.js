// Loads the packed model, draws it, and owns light, shadow, sky, water and the folding doors.
import * as THREE from 'three';
import * as G from './glsl.js?v=12262330';

export const LOW = matchMedia('(pointer:coarse)').matches || innerWidth < 800;
/** a phone that ran out of memory gets the page reloaded by its browser: the mark is still there, so the second try is drawn lighter. Forgotten as soon as the page is left. */
let tries = 0, at = ''; try { tries = +sessionStorage.getItem('walk') || 0; at = sessionStorage.getItem('at') || ''; sessionStorage.setItem('walk', tries + 1); addEventListener('pagehide', () => { sessionStorage.removeItem('walk'); }); } catch (e) { /* private mode */ }
export const LIGHT = tries > 0 || /[?&]light/.test(location.search), STOPPED = tries > 1 ? at || 'the start' : '';
export const mark = s => { try { sessionStorage.setItem('at', s); } catch (e) { /* private mode */ } };
export const canvas = document.getElementById('gl');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LIGHT, powerPreference: 'high-performance', stencil: true });
renderer.autoClear = false; renderer.info.autoReset = false; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
export const scene = new THREE.Scene(), shadowScene = new THREE.Scene();
scene.matrixWorldAutoUpdate = shadowScene.matrixWorldAutoUpdate = false;
export const camera = new THREE.PerspectiveCamera(60, 1, .08, 900);

export const stat = { shadow: 0, dirty: true };
export let index = null; export const areas = {}; export const movers = {};
const DEV = /[?&]dev/.test(location.search);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const U = {
  uSunDir: { value: V3(0, 1, 0) }, uSunCol: { value: V3(1.9, 1.52, 1.10) }, uCam: { value: V3() }, uEve: { value: 0 }, uExpo: { value: 1 }, uTime: { value: 0 }, uHdr: { value: 0 },
  uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowOn: { value: 0 }, uPal: { value: null }, uTex: { value: null }, uEnv: { value: null }, uBoxMin: { value: V3() }, uBoxMax: { value: V3() }, uEnvPos: { value: V3() }, uEnvOn: { value: 0 },
  uBrush: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uRip: { value: [...Array(8)].map(() => new THREE.Vector4()) }, uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uMeshF: { value: -1 }, uRailF: { value: -3 }, uRailC: { value: -4 }, uGlowF: { value: -2 }, uGlow: { value: 0 }, uWB: { value: V3(1, 1, 1) }, uStepH: { value: 99 }, uSlat: { value: V3(2.15, -.23, 0) }, uTouch: { value: new THREE.Vector4(14, .8, -8.4, 0) }, uStep: { value: 0 }, uLamp: { value: V3(-12.4, 11, -9.2) }, uCast: { value: .3 }, uCut: { value: 1e4 }, uCutC: { value: new THREE.Vector2(-3, -1) }, uVeil: { value: 0 }, uShK: { value: 1 }
};
const cuts = []; let cutOn = false;
export function raw(vs, fs, u = {}, o = {}) { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: { ...U, ...u }, ...o }); if (fs.includes('#ifdef CUT')) { cuts.push(m); if (cutOn) m.defines = { ...m.defines, CUT: 1 }; } return m; }
/** only the opening and the ending use the shaders that can cut the building at a level; the walk stays with the lighter ones */
export function setCut(on) { if (cutOn === on) return; cutOn = on; for (const m of cuts) { m.defines = { ...m.defines }; if (on) m.defines.CUT = 1; else delete m.defines.CUT; m.needsUpdate = true; } for (const o of scene.children) if (o.userData.inside) o.visible = !on; }
export const PAPER = new THREE.Color(); PAPER.r = .9529; PAPER.g = .9333; PAPER.b = .8902;

/* ---- small tiling textures, made here so nothing extra is downloaded ---- */
function makeTextures() {
  const S = 256, L = 8, d = new Uint8Array(S * S * 4 * L); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const lat = {}; const noise = (x, y, f, k) => { const key = f + '_' + k; const g = lat[key] || (lat[key] = Float32Array.from({ length: f * f }, rnd)); x = x / S * f; y = y / S * f; let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[((b % f + f) % f) * f + (a % f + f) % f]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const n2 = (x, y, fx, fy, k) => { const g = lat['a' + k] || (lat['a' + k] = Float32Array.from({ length: fx * fy }, rnd)); x = x / S * fx; y = y / S * fy; let i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[((b % fy + fy) % fy) * fx + (a % fx + fx) % fx]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const F = [
    (x, y) => { const c = noise(x, y, 4, 0) * .4 + noise(x, y, 9, 1) * .3 + noise(x, y, 34, 2) * .2 + noise(x, y, 128, 3) * .1; const pit = noise(x, y, 64, 4) > .93 ? -.06 : 0; return .5 + (c - .5) * .17 + pit; },              // 0 concrete
    (x, y) => { const r = Math.floor(y / 32), e = Math.min(y % 32, 32 - y % 32); return .5 + (n2(x, y, 6, 128, 5) - .5) * .12 + (((r * 7) % 5) / 5 - .4) * .10 - (e < 1.2 ? .13 : 0) + (noise(x, y, 60, 6) - .5) * .06; },            // 1 boards
    (x, y) => { return .5 + (n2(x, y, 5, 90, 7) - .5) * .22 + (n2(x, y, 3, 200, 8) - .5) * .12; },                                                                                                                                  // 2 wood
    (x, y) => { const c = n2(x, y, 5, 26, 9) * .6 + noise(x, y, 40, 10) * .4; return .5 + (c - .5) * .22 - (n2(x, y, 22, 60, 11) > .88 ? .10 : 0); },                                                                             // 3 stone
    (x, y) => { return .5 + (noise(x, y, 7, 12) - .5) * .25 + (noise(x, y, 48, 13) - .5) * .30 + (noise(x, y, 128, 14) - .5) * .34; },                                                                                              // 4 grass
    (x, y) => { return .5 + (noise(x, y, 60, 15) - .5) * .30 + (noise(x, y, 128, 16) - .5) * .28; },                                                                                                                                  // 5 gravel
    (x, y) => { return .5 + (((x >> 1) + (y >> 1)) % 2 ? .05 : -.05) + (noise(x, y, 30, 17) - .5) * .10; },                                                                                                                         // 6 fabric
    (x, y) => { return .5 + (noise(x, y, 6, 18) - .5) * .06 + (noise(x, y, 90, 19) - .5) * .045; }                                                                                                                                   // 7 plaster
  ];
  for (let l = 0; l < L; l++) for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = Math.max(0, Math.min(255, F[l](x, y) * 255)), i = (l * S * S + y * S + x) * 4; const w = l === 4 ? noise(x, y, 5, 20) * 26 - 13 : l === 0 || l === 3 ? noise(x, y, 3, 21) * 10 - 5 : 0; d[i] = v + w * .5; d[i + 1] = v; d[i + 2] = v - w * .5; d[i + 3] = 255; }
  const t = new THREE.DataArrayTexture(d, S, S, L); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
//            layer+1, tiles per metre
const TEX = { plaster: [8, .5], white: [8, .4], conc: [1, .22], board: [2, .42], floor: [1, .16], loftfloor: [1, .2], exfloor: [1, .16], bank: [1, .3], oak: [3, .7], navytop: [7, 3], navyfab: [7, 5], slate: [7, 5], linen: [7, 4], red: [7, 5], stone: [4, .6], lawn: [5, .5], path: [1, .3], gravel: [6, .9], road: [1, .3], soil: [6, .8], tan: [3, .9], pblue: [1, 1.4], pteal: [1, 1.4], pcream: [1, 1.4], ppink: [1, 1.4], pcoral: [1, 1.4], pyellow: [1, 1.4], bench: [1, .5] };
const SOFT = new Set(['leaf', 'leaf2', 'leaf3', 'palm', 'reed', 'plume', 'lowgrass']);
function makePalette(fin) {
  const n = fin.length, a = new Float32Array(n * 2 * 4);
  fin.forEach(([name, r, g, b, ro, me], i) => { a.set([r, g, b, ro], i * 4); const t = TEX[name] || [0, 0]; const lamp = name === 'lamp' || name === 'lightpanel'; a.set([me, lamp ? 1 : name === 'steplamp' ? 254 / 255 : t[0] / 255, t[1] / 8, SOFT.has(name) ? 1 : 0], (n + i) * 4); });
  const t = new THREE.DataTexture(a, n, 2, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t;
}

/* ---- what can be seen from each half second of the walk, worked out beforehand; without the file everything is simply drawn ---- */
export const all = []; let vis = null, row = -1, casters = null;
export const visKey = pathKey => pathKey + '/' + index.areas.map(a => a.verts + '.' + a.inds + '.' + a.chunks.length + '.' + a.chunks.reduce((s, c) => (s * 31 + c[2]) % 1000003, 7)).join();
export async function loadVis(pathKey) {
  try { const r = await fetch('assets/vis.json'); if (!r.ok) return; const v = await r.json(); if (v.key !== visKey(pathKey)) { console.info('vis.json is from another version, drawing everything'); return; }
    const b = Uint8Array.from(atob(v.bits), c => c.charCodeAt(0)), W = Math.ceil(all.length / 8), rows = b.length / W; for (let i = W; i < b.length; i++) b[i] ^= b[i - W]; vis = { step: v.step, W, rows, b }; row = -2; } catch (e) { console.info('no vis.json'); }
}
function setRow(k) { if (k === row) return; row = k; for (let i = 0; i < all.length; i++) { const e = all[i]; if (e && e.kind !== 1) e.mesh.visible = !vis || k < 0 || (vis.b[k * vis.W + (i >> 3)] >> (i & 7) & 1) === 1; } }
/** T = second of the walk; anything else = seen from the air (the last row) */
export function showAt(T) { setRow(!vis ? -1 : typeof T === 'number' ? Math.min(vis.rows - 2, Math.round(T / vis.step)) : vis.rows - 1); }
export function castFrom(names) { const k = names ? names.join() : ''; if (k === casters) return; casters = k; for (const e of all) if (e && e.shadow) e.shadow.visible = !names || e.name === 'site' || names.includes(e.name); stat.dirty = true; }

/* ---- loading ---- */
export async function init() {
  index = await (await fetch('assets/index.json')).json(); U.uSunDir.value.set(...index.sun); U.uTex.value = makeTextures(); U.uPal.value = makePalette(index.finish); U.uMeshF.value = index.finish.findIndex(f => f[0] === 'meshceil'); U.uRailF.value = index.finish.findIndex(f => f[0] === 'railglass'); U.uRailC.value = index.finish.findIndex(f => f[0] === 'railcurve'); U.uGlowF.value = index.finish.findIndex(f => f[0] === 'stepglow');
  let b = 0; for (const a of index.areas) { a.base = b; b += a.chunks.length; } all.length = b;
  buildSky(); buildWater(); buildFar(); buildShadow();
}
const identity = new THREE.Matrix4();
async function fetchRaw(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); const b = new Uint8Array(await r.arrayBuffer());
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;                       // some servers already unzip
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
const pending = {};
export function loadArea(name) { return pending[name] || (pending[name] = load(name)); }
async function load(name) {
  const m = index.areas.find(a => a.name === name), b = await fetchRaw(`assets/${name}.bin.gz`), N = m.verts, I = m.inds;
  const pos = new Uint16Array(N * 4), nrm = new Int8Array(N * 4), day = new Uint8Array(N * 4), eve = new Uint8Array(N * 4), idx = new Uint32Array(I);
  for (let c = 0; c < 3; c++) { const lo = c * 2 * N, hi = lo + N; let a = 0; for (let i = 0; i < N; i++) { const z = b[lo + i] | b[hi + i] << 8; a = a + ((z >>> 1) ^ -(z & 1)) & 65535; pos[i * 4 + c] = a; } }
  for (let i = 0; i < N; i++) { pos[i * 4 + 3] = b[6 * N + i] | b[7 * N + i] << 8; nrm[i * 4] = b[8 * N + i] << 24 >> 24; nrm[i * 4 + 1] = b[9 * N + i] << 24 >> 24; }
  for (let c = 0; c < 6; c++) { const o = (10 + c) * N, t = c < 3 ? day : eve; let a = 0; for (let i = 0; i < N; i++) { a = a + b[o + i] & 255; t[i * 4 + c % 3] = a; } }
  const p0 = 16 * N; for (const c of m.chunks) { let hw = -1; for (let i = c[2]; i < c[2] + c[3]; i++) { const k = b[p0 + i] | b[p0 + I + i] << 8, v = hw + 1 - k; if (!k) hw = v; idx[i] = v + c[0]; } }
  const at = { aPos: new THREE.BufferAttribute(pos, 4, true), aNrm: new THREE.BufferAttribute(nrm, 4, true), aDay: new THREE.BufferAttribute(day, 4, true), aEve: new THREE.BufferAttribute(eve, 4, true) }, ix = new THREE.BufferAttribute(idx, 1);
  if (!DEV) for (const q of [...Object.values(at), ix]) q.onUpload(function () { this.array = new this.array.constructor(0); });          // the graphics chip has its own copy now
  const own = { uMin: { value: V3(...m.min) }, uSize: { value: V3(...m.size) }, uLight: { value: new THREE.Vector2(...m.light) }, uIn: { value: name === 'site' || name === 'cafe' ? 0 : 1 } };
  const special = {}, VAR = { slats: 'SLATS', desk: 'GLOW', spiral: 'STEPS' }, pick = k => VAR[k] ? special[k] || (special[k] = { s: raw(G.solidVS, G.solidFS, own, { defines: { [VAR[k]]: 1 }, side: THREE.DoubleSide }), d: raw(G.depthVS, G.depthFS, own, { defines: { [VAR[k]]: 1 }, side: THREE.DoubleSide }) }) : null;
  const solid = raw(G.solidVS, G.solidFS, own), depth = raw(G.depthVS, G.depthFS, own, { side: THREE.DoubleSide }), glass = raw(G.solidVS, G.glassFS, own, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  solid.side = THREE.DoubleSide;
  const A = areas[name] = { name, chunks: [], own };
  m.chunks.forEach((c, n) => {
    const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(ix); g.setDrawRange(c[2], c[3]);
    const lo = V3(c[4], c[5], c[6]), hi = V3(c[7], c[8], c[9]), box = new THREE.Box3(lo, hi); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const vr = pick(index.movers[c[11]]), s = new THREE.Mesh(g, c[10] === 1 ? glass : vr ? vr.s : solid); s.matrixAutoUpdate = false; s.matrixWorldAutoUpdate = false; s.renderOrder = c[10] === 1 ? 5 : 0; scene.add(s); const e = { mesh: s, box, tris: c[3] / 3, mover: c[11], kind: c[10], name, bank: name === 'site' && lo.z < -27 && hi.y > -1 && c[10] !== 1 }; all[m.base + n] = e;
    if (!c[10]) { const h = new THREE.Mesh(g, vr ? vr.d : depth); h.matrixAutoUpdate = false; h.matrixWorldAutoUpdate = false; h.matrixWorld = s.matrixWorld; shadowScene.add(h); e.shadow = h; }
    if (c[11]) { const k = index.movers[c[11]], mv = movers[k] || (movers[k] = { m: new THREE.Matrix4(), meshes: [], box: new THREE.Box3() }); mv.meshes.push(s); mv.box.union(box); s.frustumCulled = false; if (e.shadow) e.shadow.frustumCulled = false; }
    if (index.movers[c[11]] === 'hang') { const q = new THREE.Mesh(g, raw(G.castVS, G.castFS, own, { transparent: true, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp })); q.matrixAutoUpdate = q.matrixWorldAutoUpdate = false; q.matrixWorld = s.matrixWorld; q.renderOrder = 4; q.frustumCulled = false; q.userData.inside = 1; q.visible = !cutOn; scene.add(q); e.cast = q; }
    A.chunks.push(e);
  });
  if (name === 'lobby') buildLeaves(own); if (name === 'site' && index.areas.some(a => a.name === 'far')) await loadArea('far'); const r = row, k = casters; row = -9; setRow(r); casters = null; if (k !== null) castFrom(k ? k.split(',') : null); stat.dirty = true; return A;
}
export function setMover(k, matrix, sun = true) { const v = movers[k]; if (!v) return; v.m.copy(matrix); for (const s of v.meshes) s.matrixWorld.copy(matrix); if (sun) stat.dirty = true; }
export const loadedArea = n => !!areas[n];
U.shadowDirty = () => { stat.dirty = true; };
const _a = new THREE.Matrix4(), _b = new THREE.Matrix4();
export function turnMover(k, px, pz, ang) { _a.makeTranslation(px, 0, pz).multiply(_b.makeRotationY(ang)).multiply(_b.makeTranslation(-px, 0, -pz)); setMover(k, _a); }
export function slideMover(k, dx, dy, dz) { setMover(k, _a.makeTranslation(dx, dy, dz)); }

/* ---- folding glass doors: 22 bays, three leaves each, drawn as two instanced meshes ---- */
let leaves = null;
function buildLeaves(own) {
  const n = index.units.length * 3; const box = (x0, y0, z0, x1, y1, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const w = .055, d = .022, parts = [box(0, 0, -d, w, 1, d), box(1 - w, 0, -d, 1, 1, d), box(w, 0, -d, 1 - w, .016, d), box(w, .984, -d, 1 - w, 1, d)]; const P = [], N = []; for (const g of parts) { const q = g.toNonIndexed(); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); }
  const f = new THREE.InstancedBufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const inst = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), siz = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), lit = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), lie = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  index.units.forEach((u, i) => { for (let k = 0; k < 3; k++) { siz.setXY(i * 3 + k, (u[2] - u[1]) / 3, u[4] - .06); lit.setXYZ(i * 3 + k, u[7], u[8], u[9]); lie.setXYZ(i * 3 + k, u[10], u[11], u[12]); } });
  const at = g => { g.setAttribute('iPose', inst); g.setAttribute('iSize', siz); g.setAttribute('iDay', lit); g.setAttribute('iEve', lie); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(V3(20, 3, -6), 40); return g; }; at(f);
  const gg = new THREE.InstancedBufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([w, .016, 0, 1 - w, .016, 0, 1 - w, .984, 0, w, .016, 0, 1 - w, .984, 0, w, .984, 0], 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); at(gg);
  const fr = index.finish.findIndex(q => q[0] === 'frame');
  const vs = G.COMMON + `in vec3 position,normal; in vec4 iPose; in vec2 iSize; in vec3 iDay,iEve; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vN,vO,vDay,vEve; out float vFn; void main(){ vec3 q=vec3(position.x*iSize.x,position.y*iSize.y+.065,position.z); if(position.x>.0&&position.x<.06) q.x=position.x; if(position.x>.94&&position.x<1.) q.x=iSize.x-(1.-position.x); float c=cos(iPose.w),s=sin(iPose.w); vec3 p=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)+iPose.xyz; vP=p; vO=q; vN=vec3(normal.x*c+normal.z*s,normal.y,-normal.x*s+normal.z*c); vDay=iDay; vEve=iEve; vFn=${fr}.; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
  const A = new THREE.Mesh(f, raw(vs, G.solidFS, own)), B = new THREE.Mesh(gg, raw(vs, G.glassFS, own, { defines: { LEAF: 1 }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })), C = new THREE.Mesh(f, raw(vs, G.depthFS, own, { side: THREE.DoubleSide })); B.renderOrder = 6;
  for (const x of [A, B, C]) x.matrixAutoUpdate = false; scene.add(A, B); shadowScene.add(C); leaves = { inst, open: new Float32Array(index.units.length).fill(-1) }; setLeaves(new Float32Array(index.units.length).fill(1));
}
/** open[i] 0 = closed glass wall, 1 = folded as in the model */
export function setLeaves(open) {
  if (!leaves) return; let ch = false; index.units.forEach((u, i) => {
    if (Math.abs(leaves.open[i] - open[i]) < .0005) return; leaves.open[i] = open[i]; ch = true; const L = (u[2] - u[1]) / 3, th = open[i] * 1.396, atEnd = u[5] > (u[1] + u[2]) / 2; let p = 0;
    for (let k = 0; k < 3; k++) { const a = k % 2 ? -th : th, ad = Math.cos(th) * L, off = (k % 2 ? Math.sin(th) * L : 0) * 1; let x, z, r;
      if (u[0] === 0) { x = atEnd ? u[2] - p : u[1] + p; z = -(u[3] + off); r = atEnd ? Math.PI - a : a; }                                  // along x, folds to the inside (-z)
      else { x = u[3] + off; z = atEnd ? -(u[2] - p) : -(u[1] + p); r = atEnd ? -Math.PI / 2 + a : Math.PI / 2 - a; }
      leaves.inst.setXYZW(i * 3 + k, x, 0, z, r); p += ad; }
  }); if (ch) { leaves.inst.needsUpdate = true; stat.dirty = true; }
}

/* ---- sky, water, far bank ---- */
let water, reflRT, far;
function buildSky() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g, raw(G.skyVS, G.skyFS, {}, { depthWrite: false, depthFunc: THREE.LessEqualDepth })); m.frustumCulled = false; m.renderOrder = 2; m.matrixAutoUpdate = false; scene.add(m); }
function buildWater() { const g = new THREE.BufferGeometry(), P = [], R = [0, 14, 40, 100, 240, 700], K = 28; for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < K; k++) { const a = k / K * 6.2832, b = (k + 1) / K * 6.2832, q = (r, t) => [2 + Math.cos(t) * r, -1, -30 - Math.sin(t) * r]; P.push(...q(R[i], a), ...q(R[i + 1], a), ...q(R[i + 1], b), ...q(R[i], a), ...q(R[i + 1], b), ...q(R[i], b)); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); water = new THREE.Mesh(g, raw(G.waterVS, G.waterFS, {}, { side: THREE.DoubleSide })); water.frustumCulled = false; water.matrixAutoUpdate = false; water.renderOrder = 1; scene.add(water); reflRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }); U.uRefl.value = reflRT.texture; }
function buildFar() {
  const P = [], C = []; let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const bx = (x, z, w, d, h, c, y0 = -1) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().attributes.position.array; for (let i = 0; i < g.length; i += 3) { P.push(g[i] + x, g[i + 1] + y0 + h / 2, g[i + 2] + z); C.push(...c); } };
  for (const [zz, sg] of [[-235, 1], [250, -1]]) {
    bx(0, zz - sg * 60, 1400, 120, 1.6, [.42, .40, .33]);
    for (let i = 0; i < 120; i++) { const x = -640 + i * 10.8 + R() * 6, w = 9 + R() * 14, h = R() < .12 ? 34 + R() * 26 : 11 + R() * 20, z = zz - sg * (26 + R() * 70), t = .52 + R() * .22; bx(x, z, w, 12 + R() * 8, h, [t, t * .93, t * .82]); if (R() < .5) for (let k = 0; k < 5; k++) bx(x - w * .35 + R() * w * .7, z + sg * 10.6, 1.4, .3, 1.3, [1, 1, 1], 3 + R() * (h - 6)); }
    for (let i = 0; i < 260; i++) { const x = -640 + R() * 1290, z = zz + sg * (2 - R() * 10), r = 2.6 + R() * 3.4, g = new THREE.IcosahedronGeometry(r, 0); g.scale(1.25, .85, 1); const a = g.attributes.position.array, k = .16 + R() * .10; for (let j = 0; j < a.length; j += 3) { P.push(a[j] + x, a[j + 1] + 1.2 + r * .5, a[j + 2] + z); C.push(k * .85, k * 1.12, k * .62); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); far = new THREE.Mesh(g, raw(G.farVS, G.farFS)); far.frustumCulled = false; far.matrixAutoUpdate = false; scene.add(far);
}
/* ---- one sun, one shadow map, redrawn only when something changes ---- */
let sunCam, depthRT; const SR = 34, SM = LIGHT ? 1024 : 2048, focus = V3(1e9, 0, 0);
function buildShadow() { depthRT = new THREE.WebGLRenderTarget(SM, SM, { depthTexture: new THREE.DepthTexture(SM, SM, THREE.UnsignedShortType), generateMipmaps: false, format: THREE.RedFormat }); depthRT.depthTexture.compareFunction = THREE.LessEqualCompare; depthRT.depthTexture.minFilter = depthRT.depthTexture.magFilter = THREE.LinearFilter; U.uShadow.value = depthRT.depthTexture; sunCam = new THREE.OrthographicCamera(-SR, SR, SR, -SR, 1, 170); U.uShadowOn.value = 1; }
function drawShadow(cx, cz) {
  const s = U.uSunDir.value; sunCam.position.set(cx, 0, cz).addScaledVector(s, 95); sunCam.lookAt(cx, 0, cz); sunCam.updateMatrixWorld(); sunCam.updateProjectionMatrix();
  U.uShadowM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(sunCam.projectionMatrix).multiply(sunCam.matrixWorldInverse);
  renderer.setRenderTarget(depthRT); renderer.clear(); const t0 = renderer.info.render.triangles; renderer.render(shadowScene, sunCam); stat.shadow = renderer.info.render.triangles - t0; renderer.setRenderTarget(null); stat.dirty = false; focus.set(cx, 0, cz);
}
/* ---- room reflections: one small cube picture taken inside each room, one face per frame ---- */
const cubes = {};
export function* captureEnv(key, at, box) {
  const lo = V3(box[0], box[2], -box[4]), hi = V3(box[3], box[5], -box[1]), p = V3(at[0], at[2], -at[1]), rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(.1, 400, rt); cam.position.copy(p); cam.coordinateSystem = renderer.coordinateSystem; cam.updateCoordinateSystem(); cam.updateMatrixWorld(true); rt.texture.generateMipmaps = false;
  for (let i = 0; i < 6; i++) {
    const c = U.uCam.value.clone(), on = U.uEnvOn.value, ct = U.uCut.value, ve = U.uVeil.value, r0 = row; setRow(-1); U.uCut.value = 1e4; U.uVeil.value = 0; if (stat.dirty) drawShadow(focus.x, focus.z); U.uCam.value.copy(p); U.uHdr.value = 1; U.uEnvOn.value = 0; U.uReflOn.value = 0; if (i === 5) rt.texture.generateMipmaps = true;
    renderer.setRenderTarget(rt, i); renderer.clear(); renderer.render(scene, cam.children[i]); renderer.setRenderTarget(null); U.uHdr.value = 0; U.uCam.value.copy(c); U.uEnvOn.value = on; U.uCut.value = ct; U.uVeil.value = ve; setRow(r0); yield i;
  }
  cubes[key]?.rt.dispose(); cubes[key] = { rt, p, lo, hi, eve: U.uEve.value };
}
export function useEnv(key) { const c = cubes[key]; if (!c) { U.uEnvOn.value = 0; return; } U.uEnv.value = c.rt.texture; U.uEnvPos.value.copy(c.p); U.uBoxMin.value.copy(c.lo); U.uBoxMax.value.copy(c.hi); U.uEnvOn.value = 1; }
export const envState = k => cubes[k];
scene.onBeforeRender = (r, s, cam) => { U.uInv.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); };
/* ---- frame ---- */
const mir = new THREE.PerspectiveCamera(), flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, -2, 0);
export function draw({ reflect = false, force = false } = {}) {
  renderer.info.reset(); camera.updateMatrixWorld(); const p = camera.position; U.uCam.value.copy(p);
  const f = V3(0, 0, -1).transformDirection(camera.matrixWorld), cx = Math.round((p.x + f.x * 15) / 5) * 5, cz = Math.round((p.z + f.z * 15) / 5) * 5; if (U.uEve.value < .98 && (stat.dirty || force || cx !== focus.x || cz !== focus.z)) drawShadow(cx, cz);
  U.uReflOn.value = 0;
  if (reflect) {
    const k = LIGHT ? .3 : .5, w = Math.max(2, Math.round(canvas.width * k)), h = Math.max(2, Math.round(canvas.height * k)); if (reflRT.width !== w || reflRT.height !== h) reflRT.setSize(w, h);
    mir.projectionMatrix.copy(camera.projectionMatrix); mir.projectionMatrixInverse.copy(camera.projectionMatrixInverse); mir.matrixAutoUpdate = false; mir.matrixWorldAutoUpdate = false; mir.matrixWorld.copy(flip).multiply(camera.matrixWorld); mir.matrixWorldInverse.copy(mir.matrixWorld).invert(); U.uReflM.value.copy(mir.projectionMatrix).multiply(mir.matrixWorldInverse);
    const hide = [water, ...scene.children.filter(m => m.renderOrder === 2 || m.renderOrder >= 5)].filter(m => m.visible); for (const e of all) if (e) { e.was = e.mesh.visible; if (!e.bank) e.mesh.visible = false; } hide.forEach(m => m.visible = false); U.uHdr.value = 1; const cam0 = U.uCam.value.clone(); U.uCam.value.set(p.x, -2 - p.y, p.z);
    renderer.setRenderTarget(reflRT); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, mir); renderer.setRenderTarget(null); U.uHdr.value = 0; U.uCam.value.copy(cam0); hide.forEach(m => m.visible = true); for (const e of all) if (e) e.mesh.visible = e.was; U.uReflOn.value = 1;
  }
  renderer.setClearColor(PAPER, 1); renderer.clear(); renderer.render(scene, camera);
}
export function resize(scale = 1) { const dpr = Math.min(devicePixelRatio || 1, LOW ? Math.sqrt((LIGHT ? .4e6 : .8e6) / (innerWidth * innerHeight)) : 1.75) * scale; if (canvas.width !== Math.floor(innerWidth * dpr) || canvas.height !== Math.floor(innerHeight * dpr)) { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); } const a = innerWidth / innerHeight; camera.aspect = a; camera.fov = a < .8 ? 78 : a < 1.2 ? 68 : 56; camera.updateProjectionMatrix(); }
export { THREE, identity, water };
