// The code the visitor scanned, drawn at once as flat squares while the model loads. Needs nothing else, so it shows first.
export const qr = await (await fetch('assets/qr.json')).json();
/** where the code sits on this screen, in css pixels; the 3D squares use the same place, so the change is invisible */
export function layout() {
  const w = innerWidth, h = innerHeight, wide = w / h > 1.05, s = wide ? Math.min(h * .68, w * .36) : Math.min(w * .68, h * .37);
  return wide ? { s, x: w * .5 - w * .02 - s / 2 - Math.min(40, w * .03), y: h / 2 } : { s, x: w / 2, y: s / 2 + Math.max(s * .16, h * .075) };
}
const svg = document.getElementById('qr');
export function flat() {
  const l = layout(); svg.setAttribute('viewBox', `0 0 ${qr.n} ${qr.n}`); svg.style.cssText = `width:${l.s}px;height:${l.s}px;left:${l.x - l.s / 2}px;top:${l.y - l.s / 2}px`;
  if (!svg.firstChild) svg.innerHTML = `<path d="${qr.rows.map((r, y) => [...r].map((c, x) => c === '1' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/>`;
}
flat(); addEventListener('resize', flat);
