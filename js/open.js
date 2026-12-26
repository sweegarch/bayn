// The opening: the squares stand up, take the real roof heights, and a thin brass line turns them into the building from the ground up.
// The ending runs the same thing backwards after a flight over the roofs.
import * as W from './world.js?v=12262330';
import * as G from './glsl.js?v=12262330';
import { qr, layout } from './qr.js?v=12262330';
import { pose, TOTAL } from './walk.js?v=12262330';
const { THREE, U, camera, scene, raw } = W, D = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, soft = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const N = qr.n, SIDE = 96, M = SIDE / N, CX = -3, CY = 1;                 // the code covers the whole site, map north up
export const OPEN = 7.8, FLY = 10, FOLD = 5.6;
const uRise = { value: 0 }; let blocks;

export function build() {
  const H = W.index.heights, b = Uint8Array.from(atob(H.data), c => c.charCodeAt(0)), at = (x, y) => { const i = Math.floor(x - H.x0), j = Math.floor(y - H.y0); return i < 0 || j < 0 || i >= H.w || j >= H.h ? -1 : b[j * H.w + i] / 17 - 1; };
  const I = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (qr.rows[r][c] === '1') {
    const x = CX + (c - (N - 1) / 2) * M, y = CY - (r - (N - 1) / 2) * M, h = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) h.push(at(x + i * M * .3, y + j * M * .3)); h.sort((p, q) => p - q);
    I.push(x, -y, Math.max(0, h[5]), Math.hypot(x - CX, y - CY) / SIDE * .62);
  }
  const P = [], Nn = [], box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = box.attributes.position.array, n = box.attributes.normal.array; for (let i = 0; i < p.length; i += 3) if (n[i + 1] > -.5) { P.push(p[i], p[i + 1] + .5, p[i + 2]); Nn.push(n[i], n[i + 1], n[i + 2]); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(I), 4)); g.instanceCount = I.length / 4;
  blocks = new THREE.Mesh(g, raw(G.COMMON + `in vec3 position,normal; in vec4 iB; uniform mat4 viewMatrix,projectionMatrix; uniform float uRise; out vec3 vP,vN; out float vK; void main(){ float k=sst(iB.w,iB.w+.5,uRise); vP=vec3(iB.x,0.,iB.y)+vec3(position.x*${(M * 1.004).toFixed(4)}*(1.-.08*k),position.y*(.03+k*iB.z),position.z*${(M * 1.004).toFixed(4)}*(1.-.08*k)); vN=normal; vK=k*min(iB.z*.4,1.); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    G.COMMON + `in vec3 vP,vN; in float vK; out vec4 o; void main(){ float e=vP.y-cutH(vP), w=fwidth(e); if(e<0.) discard; vec3 n=vec3(.1333,.2,.3451), t=vec3(.725,.804,.902); vec3 c=vN.y>.5?mix(n,t,vK*.14):mix(n,t,vK*(vN.z>.5?.34:vN.x<-.5?.46:.18)); o=vec4(mix(BRASS,c,smoothstep(w*1.1,w*2.1,e)),1.); }`, { uRise }));
  blocks.frustumCulled = false; blocks.matrixAutoUpdate = blocks.matrixWorldAutoUpdate = false; blocks.layers.set(1); scene.add(blocks);
}
/* ---- smooth curves through a few camera places ---- */
function curve(K) {
  const m = K.map((k, i) => k.map((v, c) => { if (!c || !i || i === K.length - 1) return 0; const a = K[i - 1], b = K[i + 1], h0 = k[0] - a[0], h1 = b[0] - k[0], d0 = (v - a[c]) / h0, d1 = (b[c] - v) / h1; return (h1 * d0 + h0 * d1) / (h0 + h1); }));
  return x => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], s = clamp((x - a[0]) / h), s2 = s * s, s3 = s2 * s; return a.map((v, c) => (2 * s3 - 3 * s2 + 1) * v + (s3 - 2 * s2 + s) * h * m[i][c] + (3 * s2 - 2 * s3) * b[c] + (s3 - s2) * h * m[i + 1][c]); };
}
const dir = (yaw, pit) => [Math.sin(yaw) * Math.cos(pit), Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)];
/** 0 = straight above the flat code, 1 = standing at the start of the walk */
let rigOf = null, rigKey = ''; function rig(k) {
  const key = innerWidth + 'x' + innerHeight + camera.fov; if (key !== rigKey) {
    rigKey = key; const l = layout(), px = SIDE / l.s, H = px * innerHeight / 2 / Math.tan(camera.fov * D / 2), q = pose(0, {}), d = dir(q.yaw, q.pitch), e = 24, f = camera.aspect < 1 ? 1 : .74;
    rigOf = curve([[0, CX - (l.x - innerWidth / 2) * px, 0, -CY + (innerHeight / 2 - l.y) * px, 0, -90 * D, Math.log(H)], [.3, -3, 2, 1, .10, -66 * D, Math.log(150 * f)], [.62, -1, 3, -4, .26, -30 * D, Math.log(82 * f)], [1, q.x + d[0] * e, q.h + d[1] * e, -q.y + d[2] * e, q.yaw, q.pitch, Math.log(e)]]);
  }
  const [, x, y, z, yaw, pit, ld] = rigOf(k), d = dir(yaw, pit), r = Math.exp(ld); return [x - d[0] * r, y - d[1] * r, z - d[2] * r, yaw, pit];
}
const E = new THREE.Euler(0, 0, 0, 'YXZ'), look = ([x, y, z, yaw, pit]) => { camera.position.set(x, y, z); E.set(pit, -yaw, 0); camera.quaternion.setFromEuler(E); camera.updateMatrixWorld(); };
/** how much of the building stands: cut = level of the brass line, up = squares standing, v = cream paper around it */
function stage(cut, up, v) { U.uCut.value = cut; uRise.value = up; U.uVeil.value = v; U.uShK.value = sst(1, 9, cut); blocks.visible = true; cut > -1.9 ? camera.layers.enableAll() : camera.layers.set(1); W.setCut(true); }
export function still() { camera.near = .4; camera.updateProjectionMatrix(); look(rig(0)); stage(-3, 0, 1); }
export function whole() { U.uCut.value = 1e4; U.uVeil.value = 0; U.uShK.value = 1; blocks.visible = false; camera.layers.set(0); W.setCut(false); if (camera.near !== .08) { camera.near = .08; camera.updateProjectionMatrix(); } }
const camK = curve([[0, 0], [1.2, .05], [3, .28], [5.4, .5], [OPEN, 1]]);
/** second t of the opening; true when it is over */
export function openAt(t) {
  if (t >= OPEN) { whole(); return true; } look(rig(camK(t)[1]));
  stage(-2.2 + 17.2 * clamp((t - 2.1) / 3.7) + 90 * clamp((t - 5.6) / 1.2) ** 2, clamp((t - .15) / 2.3), 1 - sst(3.8, 6.4, t)); return false;
}
let flyOf = null; export function startFold(q) { const e = rig(.56); flyOf = curve([[0, q.x, q.h, -q.y, q.yaw, q.pitch], [1.9, -23.4, 2.5, -31.5, .04, -.03], [4.3, -20.5, 13, -38, .10, -.20], [6.9, -14, 34, -18, .20, -.40], [FLY, ...e]]); }
/** second t of the ending; true when the code lies flat again */
export function foldAt(t) {
  if (t < FLY) { look(flyOf(t).slice(1)); if (t > 1.9 && camera.near !== .4) { camera.near = .4; camera.updateProjectionMatrix(); } return false; }
  const s = (t - FLY) / FOLD; if (s >= 1) { still(); return true; } look(rig(.56 * (1 - soft(s)))); stage(s < .16 ? 105 - 90 * (s / .16) ** .5 : 15 - 17.4 * sst(.16, .74, s) * 1.02, 1 - sst(.55, .97, s), sst(.02, .4, s)); return false;
}
export const lastPose = () => pose(TOTAL, {});
