// The whole walk in one list. Coordinates are the project's own plan metres:
// x to the right, y towards the river (map north is up the page), h = height of the floor you stand on (ground floor = 0).
//   cam   [second, x, y, h,   looking at x, y, height]      seconds start at 0 in every room, so rooms can be added or moved freely
//   say   [from second, to second, words]                   short captions
//   stops [second, name]                                    the dots
//   moves what opens or slides as you pass                  (seconds of the same room)
//   act   the one thing to do                               from / to = seconds in which it can be touched
export const EYE = 1.62;
export const rooms = [
  {
    id: 'garden', name: 'Garden and court', areas: ['site', 'lobby'], pin: [-1.9, -14, 0],
    cam: [
      [0, -1.95, -27.6, 0, -1.2, -6, 2.9],
      [4.2, -1.95, -21.4, 0, 1.0, 0, 3.3],
      [8.0, -1.95, -15.9, 0, 3.2, -2, 2.8],
      [11.2, -1.75, -13.2, 0, 1.7, -10.7, 1.2],
      [14.6, -1.65, -12.0, 0, 2.2, -10.3, 1.0],
      [18.0, -1.7, -9.0, 0, 7.5, 1.5, 2.7],
      [21.4, 0.5, -5.3, 0, 13, 4.2, 2.8],
      [24.4, 4.4, -3.1, 0, 17, 4.6, 2.8],
      [27.4, 7.9, -0.2, 0, 19, 5.2, 2.4],
      [29.8, 10.3, 2.1, 0, 15.5, 9.2, 1.7]
    ],
    say: [[1, 8, 'You arrive from the south, on the path that runs straight to the river.'], [19, 27, 'The lobby opens to the covered court with folding glass doors.']],
    stops: [[0.6, 'Garden path'], [12.8, 'Tall grass'], [24.4, 'Covered court']],
    moves: [{ part: 'bays', first: 0, last: 4, from: 20, each: .75, take: 3 }, { part: 'bays', first: 18, last: 21, from: 17.5, each: .6, take: 3 }],
    act: { kind: 'grass', from: 9.2, to: 17.4, sign: 'Swipe the grass', done: 'Brushed the tall grass' }
  },
  {
    id: 'lobby', name: 'Lobby', areas: ['lobby', 'site'], pin: [18, 8, 0], env: { at: [18.5, 7.4, 2.2], box: [8.85, 4.2, 0, 35.1, 19.05, 5.95] },
    cam: [
      [0, 11.3, 4.1, 0, 15.2, 9.3, 1.5],
      [2.6, 12.1, 5.9, 0, 15.4, 9.3, 1.5],
      [6.0, 13.6, 6.5, 0, 14.6, 9.2, 1.15],
      [9.4, 14.9, 6.6, 0, 15.4, 9.3, 1.15],
      [12.4, 17.4, 6.6, 0, 24, 8.2, 1.8],
      [15.4, 20.3, 7.0, 0, 27, 9.7, 1.3],
      [18.6, 21.7, 7.6, 0, 27.6, 10.2, 1.4],
      [21.6, 22.3, 9.0, 0, 28.6, 13.6, 2.9],
      [24.2, 22.2, 11.5, 0, 28.8, 15.0, 2.6]
    ],
    say: [[.5, 9, 'Reception desk, in stone and white.'], [14, 22, 'Waiting area under the stair, open to the court.']],
    stops: [[7.4, 'Reception'], [18.6, 'Waiting area']],
    moves: [{ part: 'bays', first: 5, last: 17, from: 7.5, each: .85, take: 3 }],
    act: { kind: 'desk', from: 4, to: 11, sign: 'Hold the desk', done: 'Lit the reception desk' }
  },
  {
    id: 'studio', name: 'Café terrace', areas: ['studio', 'work', 'lobby'], pin: [18, 24, 6], env: { at: [20, 24, 7.9], box: [8.85, 19.05, 6, 25.05, 29.05, 11.9] },
    cam: [
      [0, 22.6, 14.1, 0, 29.2, 15.2, 2.6],
      [2.8, 24.8, 17.0, 0, 29.6, 14.6, 2.8],
      [5.6, 28.2, 18.0, 0, 29.9, 14, 2.4],
      [7.9, 29.7, 17.0, 0, 29.8, 11, 3.0],
      [10.8, 29.85, 14.6, 1.25, 29.4, 9, 4.2],
      [13.4, 29.8, 12.4, 2.5, 26, 10.2, 5.4],
      [15.7, 28.7, 11.72, 2.6, 21, 11.8, 6.0],
      [18.9, 25.7, 11.7, 4.25, 17.6, 13.4, 7.2],
      [22.2, 22.5, 11.8, 6, 19.6, 18.0, 7.4],
      [25.0, 21.7, 13.7, 6, 21.6, 20.0, 7.5],
      [27.8, 22.1, 16.4, 6, 22.6, 22, 7.5],
      [30.2, 22.7, 18.6, 6, 20.6, 25, 7.4],
      [33.2, 22.3, 20.9, 6, 14.8, 24.4, 7.3],
      [36.4, 21.0, 22.7, 6, 16.6, 25.6, 7.1],
      [39.8, 19.9, 23.15, 6, 19.7, 24.8, 6.95],
      [43.2, 19.2, 23.3, 6, 19.6, 24.9, 6.95],
      [46.2, 18.25, 24.2, 6, 17.6, 30, 7.4],
      [49.0, 18.8, 25.95, 6, 21, 33, 7.0],
      [52.2, 21.4, 26.9, 6, 23.5, 35, 6.4],
      [55.2, 23.3, 25.4, 6, 24.6, 19, 7.4],
      [58.0, 23.6, 22.2, 6, 22.6, 14, 7.5]
    ],
    say: [[22, 28, 'Upstairs, the hall runs around the opening over the lobby.'], [31.5, 38, 'Café tables in the open air, facing the Nile.']],
    stops: [[10.8, 'Stair'], [25, 'Upper hall'], [41.5, 'Café table'], [52.2, 'Nile view']],
    moves: [{ part: 'swing', doors: ['door_studioL', 'door_studioR'], deg: 96, from: 26.4, to: 29.6 }],
    act: { kind: 'draw', from: 37.6, to: 45, sign: 'Draw on the table', done: 'Drew on a café table' }
  },
  {
    id: 'cafe', name: 'Outdoor café', areas: ['cafe', 'studio', 'site'], pin: [2.5, 1.2, 6],
    cam: [
      [0, 22.9, 18.9, 6, 22.6, 12, 7.3],
      [1.8, 22.0, 17.4, 6, 24.6, 11, 6.9],
      [3.4, 21.7, 15.0, 6, 24.4, 8.6, 6.9],
      [5.0, 21.7, 12.6, 6, 22.7, 8.0, 7.1],
      [6.3, 21.6, 10.8, 6, 18.8, 8.5, 7.2],
      [7.5, 20.7, 9.8, 6, 15, 8.9, 7.4],
      [9.0, 18.9, 9.6, 6, 9, 6.6, 7.6],
      [12.2, 14.0, 8.6, 6, 3, 2, 7.8],
      [15.2, 10.6, 6.0, 6, 0, 0.6, 7.7],
      [18.2, 8.9, 2.7, 6, -2, 0.2, 7.6],
      [21.4, 6.2, 1.25, 6, -4, 1.0, 8.2],
      [24.8, 4.2, 1.15, 6, -3.4, 1.3, 9.2],
      [28.2, 2.9, 1.15, 6, -3.8, 1.3, 9.0],
      [31.2, 0.6, 1.35, 6, -4.6, 0.9, 7.3],
      [34.2, -1.1, 3.0, 6, -0.6, 9, 7.4],
      [37.2, -0.3, 6.6, 6, 4, 18, 7.0],
      [40.2, 2.4, 10.6, 6, 5, 26, 5.6]
    ],
    say: [[11, 19, 'The outdoor café, above the entrance path.'], [30, 36, 'The bar, with the garden below.']],
    stops: [[12.2, 'Roof terrace'], [26, 'Pergola'], [31.2, 'Bar']],
    moves: [{ part: 'slide', doors: ['slide_terrace0', 'slide_terrace1', 'slide_terrace2'], from: 4.4, to: 7.6 }],
    act: { kind: 'pergola', from: 22.4, to: 30, sign: 'Spread two fingers', done: 'Opened the pergola' }
  },
  {
    id: 'river', name: 'Stair to the river', areas: ['site'], pin: [4, 28.5, 0],
    cam: [
      [0, 4.6, 13.7, 6, 4.4, 27, 4.4],
      [3.0, 4.95, 16.0, 4.7, 3.6, 30, 2.6],
      [5.8, 4.9, 19.0, 3.4, 1.5, 33, 1.2],
      [8.6, 4.7, 21.4, 2.55, 0, 35, .6],
      [11.2, 4.4, 23.7, 1.7, -1, 36, .4],
      [13.8, 4.1, 26.0, .8, -1, 37, .2],
      [16.8, 3.5, 28.5, 0, 0, 36.5, -.4],
      [20.0, 3.0, 30.2, 0, 1.0, 34.6, -1],
      [23.6, 2.3, 30.5, 0, -.8, 35, -1],
      [26.4, .8, 30.0, 0, -9, 33, 1.2]
    ],
    say: [[.5, 8, 'A wide stair steps down from the terrace to the Nile.'], [17, 25, 'The edge stays open to the water.']],
    stops: [[1, 'Stair'], [21.6, 'River edge']],
    moves: [{ part: 'steps', from: -3, to: 6.5 }],
    act: { kind: 'water', from: 16.6, to: 26, sign: 'Touch the water', done: 'Made ripples on the river' }
  },
  {
    id: 'exhibition', name: 'Exhibition', areas: ['exh', 'site'], pin: [-13.5, 12, 0], env: { at: [-11, 9, 2.4], box: [-20.85, 4.3, 0, -6.15, 19.45, 7.6] },
    cam: [
      [0, -1.0, 28.4, 0, -4.6, 20, 1.9],
      [3.4, -2.2, 23.8, 0, -4.8, 12, 2.0],
      [6.8, -2.7, 18.4, 0, -6, 11.4, 2.0],
      [9.8, -3.6, 14.4, 0, -9, 11.4, 1.9],
      [12.4, -5.5, 12.2, 0, -12.6, 11.8, 2.4],
      [15.2, -7.8, 11.4, 0, -13.6, 12, 2.9],
      [18.4, -9.3, 10.0, 0, -13.4, 10.6, 2.8],
      [21.6, -10.5, 8.7, 0, -9.3, 5.2, 1.5],
      [24.8, -12.6, 8.0, 0, -12.2, 4.9, 1.4],
      [28.0, -15.5, 8.0, 0, -17.8, 5.0, 1.4],
      [31.2, -17.8, 9.3, 0, -20.5, 10.4, 1.3],
      [34.4, -18.2, 11.9, 0, -20.6, 13.6, 1.3],
      [37.6, -17.8, 14.6, 0, -20.6, 17.4, 1.6],
      [40.8, -16.4, 16.5, 0, -14, 12.6, 2.9],
      [44.2, -15.1, 16.8, 0, -13.5, 12.4, 2.9],
      [47.2, -12.9, 16.6, 0, -8.8, 16.9, 1.0],
      [50.2, -11.2, 14.9, 0, -7.6, 15.8, 1.0],
      [53.0, -9.5, 13.0, 0, -4, 12.0, 1.8],
      [55.6, -7.1, 12.1, 0, 0, 12.6, 1.8]
    ],
    say: [[14, 21, 'Pieces hang in a spiral over a lit glass floor.'], [22, 29, 'Chrome frames hold furniture prototypes.'], [30, 36, 'A wall of small displays.'], [46.5, 52, 'Arch chairs on the stepped stage.']],
    stops: [[16.6, 'Glass floor'], [25, 'Chrome frames'], [33, 'Small displays'], [42.6, 'Hanging pieces'], [49, 'Arch chairs']],
    moves: [{ part: 'slide', doors: ['slide_exh0', 'slide_exh1', 'slide_exh2'], from: 7.4, to: 11 }],
    act: { kind: 'spin', from: 38.8, to: 46, sign: 'Turn the hanging pieces', done: 'Turned the hanging pieces' }
  },
  {
    id: 'loft', name: 'Work-live loft', areas: ['loft', 'site'], pin: [-24.3, 24, 0], env: { at: [-24.1, 23.4, 1.9], box: [-27.85, 19.7, 0, -20.85, 28.05, 5.7] },
    cam: [
      [0, -4.9, 12.5, 0, -2.0, 19, 1.9],
      [2.6, -3.1, 15.2, 0, -2.6, 27, 1.7],
      [5.6, -2.7, 20.6, 0, -9, 33, 1.5],
      [8.6, -4.0, 26.6, 0, -16, 32.2, 1.6],
      [11.6, -8.6, 30.3, 0, -21, 32, 1.5],
      [15.4, -17.4, 30.8, 0, -28, 29.4, 2.3],
      [18.8, -25.0, 30.8, 0, -30, 26.4, 2.4],
      [21.4, -28.7, 29.3, 0, -29.4, 22, 2.0],
      [24.2, -29.3, 25.0, 0, -28.8, 18, 1.8],
      [27.0, -29.0, 20.6, 0, -27.2, 13, 1.9],
      [29.6, -27.3, 18.3, 0, -24, 18.9, 1.7],
      [32.0, -25.2, 18.05, 0, -24.1, 21.4, 1.7],
      [34.6, -24.25, 19.5, 0, -24.0, 25, 1.8],
      [37.6, -24.15, 21.2, 0, -22.4, 23.6, 2.3],
      [41.0, -24.05, 22.4, 0, -22.2, 23.3, 1.9],
      [44.4, -23.95, 23.5, 0, -22.4, 25.2, 1.6],
      [47.6, -23.7, 24.6, 0, -23.2, 30, 1.6],
      [51.0, -23.5, 25.2, 0, -23.4, 35, 1.1]
    ],
    say: [[17, 26, 'The lofts stand on their own, each facing the river.'], [36, 43, 'Kitchen, workspace and living area on one floor; a spiral stair goes up.']],
    stops: [[15.4, 'River walk'], [41, 'Spiral stair'], [50.6, 'Living area']],
    moves: [{ part: 'swing', doors: ['door_loftL'], deg: 92, from: 29.4, to: 32.6 }],
    act: { kind: 'steps', from: 38, to: 46, sign: 'Slide up the stair', done: 'Lit the spiral stair' }
  }
];

/* ---- turned into smooth curves: the same maths for position, height and look, so nothing ever snaps ---- */
let at = 0; const K = [];
for (const r of rooms) {
  r.start = at; const last = r.cam[r.cam.length - 1][0];
  for (const c of r.cam) { const e = [c[1], c[2], c[3] + EYE], d = [c[4] - e[0], c[5] - e[1], c[6] - e[2]]; K.push([at + c[0], ...e, Math.atan2(d[0], d[1]), Math.atan2(d[2], Math.hypot(d[0], d[1]))]); }
  const n = rooms[rooms.indexOf(r) + 1]; let gap = 0;
  if (n) { const a = r.cam[r.cam.length - 1], b = r.cam[r.cam.length - 2], q = n.cam[0], w = n.cam[1], v = (Math.hypot(a[1] - b[1], a[2] - b[2]) / (a[0] - b[0]) + Math.hypot(w[1] - q[1], w[2] - q[2]) / (w[0] - q[0])) / 2; gap = Math.max(.8, Math.hypot(q[1] - a[1], q[2] - a[2]) / Math.max(v, .5)); }
  r.len = last + gap; at += r.len;
}
for (let i = 1; i < K.length; i++) { while (K[i][4] - K[i - 1][4] > Math.PI) K[i][4] -= 2 * Math.PI; while (K[i][4] - K[i - 1][4] < -Math.PI) K[i][4] += 2 * Math.PI; }
export const TOTAL = K[K.length - 1][0];
const M = K.map((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)], h0 = k[0] - a[0], h1 = b[0] - k[0]; return k.map((v, c) => { if (!c) return 0; if (!h0) return c > 3 ? 0 : (b[c] - v) / h1; if (!h1) return 0; const d0 = (v - a[c]) / h0, d1 = (b[c] - v) / h1; if (c > 2 && d0 * d1 <= 0) return 0; const m = (h1 * d0 + h0 * d1) / (h0 + h1); return c > 2 ? Math.sign(m) * Math.min(Math.abs(m), 2.5 * Math.min(Math.abs(d0), Math.abs(d1))) : m; }); });
/** place and look at second T: plan x, y, eye height, yaw, pitch */
export function pose(T, out = {}) {
  T = Math.min(Math.max(T, 0), TOTAL); let lo = 0, hi = K.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (K[m][0] <= T) lo = m; else hi = m; }
  const a = K[lo], b = K[hi], h = b[0] - a[0], s = (T - a[0]) / h, s2 = s * s, s3 = s2 * s, f = c => (2 * s3 - 3 * s2 + 1) * a[c] + (s3 - 2 * s2 + s) * h * M[lo][c] + (3 * s2 - 2 * s3) * b[c] + (s3 - s2) * h * M[hi][c];
  out.x = f(1); out.y = f(2); out.h = f(3); out.yaw = f(4); out.pitch = f(5); return out;
}
/** changes with every edit of the path; the precomputed lists of what can be seen are only used while it matches */
export const KEY = K.reduce((a, k) => k.reduce((b, v) => (b * 31 + Math.round(v * 1000)) % 2147483647, a), 7);
export function roomAt(T) { let i = rooms.length - 1; while (i > 0 && rooms[i].start > T + 1e-6) i--; return i; }
