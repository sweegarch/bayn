// Bird's-eye view: the whole building from above, one numbered pin per room. The camera backs off until every pin fits this screen.
import * as W from './world.js?v=12262330';
import { rooms } from './walk.js?v=12262330';
const { THREE, camera } = W, D = Math.PI / 180, box = document.getElementById('pins'), list = document.getElementById('legend'), E = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3();
let P = [], key = '', fit = null; const soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export function build(tap) {
  const H = W.index.heights, b = Uint8Array.from(atob(H.data), c => c.charCodeAt(0)); rooms.forEach((r, i) => {
    const [x, y] = r.pin, h = b[Math.floor(y - H.y0) * H.w + Math.floor(x - H.x0)] / 17 - 1, a = document.createElement('button'), l = document.createElement('button'); P.push([x, Math.max(h, 0) + .6, -y]);
    a.textContent = i + 1; a.setAttribute('aria-label', r.name); a.onclick = () => tap(i); box.append(a); l.innerHTML = `<b>${i + 1}</b>`; l.append(r.name); l.onclick = () => tap(i); l.setAttribute('aria-hidden', 'true'); l.tabIndex = -1; list.append(l);
  });
}
const put = (f, k) => { const c = Math.cos(f.pit), r = f.r * k; camera.position.set(f.x - Math.sin(f.yaw) * c * r, f.y - Math.sin(f.pit) * r, f.z + Math.cos(f.yaw) * c * r); E.set(f.pit, -f.yaw, 0); camera.quaternion.setFromEuler(E); camera.updateMatrixWorld(); };
function solve() {
  const tall = camera.aspect < .95, f = { yaw: tall ? 90 * D : 0, pit: tall ? -64 * D : -50 * D, x: -3, y: 4, z: -12, r: 100 }, wide = innerWidth, high = innerHeight, foot = list.offsetHeight + 34;
  const lim = { l: -1 + 60 / wide, r: 1 - 60 / wide, t: 1 - 2 * 86 / high, b: -1 + 2 * foot / high }, all = [...P, [-45, 5, -33], [38, 6, -8], [38, 11, -26], [-30, 0, 8], [30, 0, 8]];
  for (let i = 0; i < 24; i++) {
    put(f, 1); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; all.forEach((p, n) => { v.set(...p).project(camera); const s = n < P.length ? 1 : .96; x0 = Math.min(x0, v.x * s); x1 = Math.max(x1, v.x * s); y0 = Math.min(y0, v.y * s); y1 = Math.max(y1, v.y * s); });
    const ty = Math.tan(camera.fov * D / 2) * f.r, tx = ty * camera.aspect, dx = ((x0 + x1) / 2 - (lim.l + lim.r) / 2) * tx, dy = ((y0 + y1) / 2 - (lim.t + lim.b) / 2) * ty / Math.sin(-f.pit), s = Math.sin(f.yaw), c = Math.cos(f.yaw); f.x += dx * c + dy * s; f.z += dx * s - dy * c;
    f.r *= 1 + (Math.max((x1 - x0) / (lim.r - lim.l), (y1 - y0) / (lim.t - lim.b)) - 1) * .7;
  }
  return f;
}
/** t seconds after opening the view; pin >= 0 dives towards that pin */
export function at(t, pin = -1, d = 0) {
  const k = innerWidth + 'x' + innerHeight; if (k !== key) { key = k; fit = solve(); }
  let f = fit, z = 1 - .13 * (1 - soft(t / 1.5)); if (pin >= 0) { const s = soft(d) * .8; f = { ...fit, x: fit.x + (P[pin][0] - fit.x) * s, y: fit.y + (P[pin][1] - fit.y) * s, z: fit.z + (P[pin][2] - fit.z) * s }; z *= 1 - .72 * soft(d); }
  put(f, z); P.forEach((p, i) => { v.set(...p).project(camera); box.children[i].style.transform = `translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`; });
}
export function mark(i) { [...box.children].forEach((b, n) => b.classList.toggle('on', n === i)); [...list.children].forEach((b, n) => b.classList.toggle('on', n === i)); }
