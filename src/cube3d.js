// Canvas 3D cube. The cube is cut into slabs along the turning axis; each slab is a convex box,
// so drawing slabs back to front with hidden faces skipped is always correct.
const REAL = { W: '#f7f7f4', Y: '#ffd21a', G: '#12a150', B: '#1f5fe0', R: '#dd2230', O: '#ff7a14' };
const COLNAME = { W: 'white', Y: 'yellow', G: 'green', B: 'blue', R: 'red', O: 'orange' };
// home face -> real colour, for a cross colour held on the bottom
function schemeFor(cross) {
  const base = { U: 'W', D: 'Y', F: 'G', B: 'B', R: 'R', L: 'O' }, want = 'GB'.includes(cross) ? 'W' : 'G';
  for (const a of ['', 'x', 'x2', "x'", 'z', "z'"]) for (const b of ['', 'y', 'y2', "y'"]) {
    const s = apply(solved(), a + ' ' + b), o = {};
    for (const st of s) if (kind(st.p) === 1) o[Object.keys(FACES).find(f => eq(FACES[f], st.n))] = base[st.c];
    if (o.D === cross && o.F === want) return o;
  }
}
const mix = (a, b, t) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), p = h(a), q = h(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rotA = (v, ax, th) => { const c = Math.cos(th), s = Math.sin(th), [x, y, z] = v; return ax === 0 ? [x, c * y - s * z, s * y + c * z] : ax === 1 ? [c * x + s * z, y, c * z - s * x] : [c * x - s * y, s * x + c * y, z]; };
// tangent axes of each face normal
const TAN = n => n[0] ? [[0, 1, 0], [0, 0, 1]] : n[1] ? [[0, 0, 1], [1, 0, 0]] : [[1, 0, 0], [0, 1, 0]];
const RR = (() => { const o = [], r = .15, e = .43; for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) for (let i = 0; i <= 3; i++) { const a = (a0 + i * 30) * Math.PI / 180; o.push([sx * (e - r) + r * Math.cos(a), sy * (e - r) + r * Math.sin(a)]); } return o; })();
/* look(sticker) -> 0 faded grey, 1 quiet colour, 2 full colour, 3 full colour with a ring */
function drawCube(ctx, W, H, s, { yaw = -34, pitch = 27, scheme, look = () => 2, turn = null, ring = '#ff2d8a', zoom = 1, shift = 0 }) {
  const Y = yaw * Math.PI / 180, P = pitch * Math.PI / 180, D = 11, k = Math.min(W, H) * .186 * zoom * D;
  const cam = v => rotA(rotA(v, 1, Y), 0, P);                       // model -> camera space
  const scr = v => { const c = cam(v), f = k / (D - c[2]); return [W * (.5 + shift) + c[0] * f, H / 2 - c[1] * f]; };
  const eye = rotA(rotA([0, 0, D], 0, -P), 1, -Y);                   // eye in model space
  ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round';
  const slabs = [];
  if (turn) { const [ax, t, ang] = turn; for (const v of [-1, 0, 1]) { const l = slabs[slabs.length - 1], m = t(v); if (l && l.m === m) l.hi = v; else slabs.push({ ax, lo: v, hi: v, m, a: m ? ang : 0 }); } }
  else slabs.push({ ax: 0, lo: -1, hi: 1, m: false, a: 0 });
  if (slabs.length > 1) { const e = eye[slabs[0].ax]; slabs.sort((a, b) => { const d = q => e > q.hi + .5 ? e - q.hi : e < q.lo - .5 ? q.lo - e : 0; return d(b) - d(a); }); }
  const poly = (pts, fill, stroke, w) => { ctx.beginPath(); pts.forEach((p, i) => { const q = scr(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); } };
  const light = n => { const c = cam(n); return Math.max(0, .16 - .22 * c[1] * .5 - .1 * c[2]); };
  for (const sl of slabs) {
    const R = v => sl.a ? rotA(v, sl.ax, sl.a) : v, mn = [-1.5, -1.5, -1.5], mx = [1.5, 1.5, 1.5]; mn[sl.ax] = sl.lo - .5; mx[sl.ax] = sl.hi + .5;
    const vis = (n, d) => { const rn = R(n); return dot(rn, eye) > d; };
    for (const f in FACES) { const n = FACES[f], i = n.findIndex(Boolean), d = n[i] > 0 ? mx[i] : -mn[i]; if (!vis(n, d)) continue;
      const [a, b] = [0, 1, 2].filter(q => q !== i), c = (u, v) => { const p = [0, 0, 0]; p[i] = n[i] * d; p[a] = u; p[b] = v; return R(p); };
      poly([c(mn[a], mn[b]), c(mx[a], mn[b]), c(mx[a], mx[b]), c(mn[a], mx[b])], '#17171c', '#17171c', 3); }
    const rings = [];
    for (const st of s) { const v = st.p[sl.ax]; if (v < sl.lo || v > sl.hi || !vis(st.n, 1.5)) continue;
      const [ta, tb] = TAN(st.n), L = look(st), base = REAL[scheme[st.c]], sh = light(R(st.n));
      const o = [0, 1, 2].map(i => st.p[i] + st.n[i] * .505), pt = (q, z) => R([0, 1, 2].map(i => o[i] + ta[i] * q[0] * z + tb[i] * q[1] * z));
      const col = L === 0 ? '#55565f' : L === 1 ? mix(base, '#3a3b43', .52) : base;
      poly(RR.map(q => pt(q, 1)), mix(col, '#000000', sh)); if (L === 3) rings.push(RR.map(q => pt(q, 1.03))); }
    for (const r of rings) poly(r, null, ring, Math.max(2.5, Math.min(W, H) * .013));
  }
}
class CubeView {
  constructor(cv, opt) { Object.assign(this, { cv, yaw: -34, pitch: 27, state: solved(), turn: null, look: () => 2, zoom: 1 }, opt); this.home = [this.yaw, this.pitch]; this.ctx = cv.getContext('2d'); this.raf = 0;
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(cv); this.fit();
    if (opt.drag !== false) { let last = null;
      cv.style.touchAction = 'pan-y';
      cv.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
      cv.addEventListener('pointermove', e => { if (!last) return; this.yaw += (e.clientX - last[0]) * .6; this.pitch = Math.max(-80, Math.min(80, this.pitch + (e.clientY - last[1]) * .5)); last = [e.clientX, e.clientY]; this.draw(); });
      for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { last = null; }); } }
  fit() { const r = this.cv.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); if (!r.width) return; this.cv.width = Math.round(r.width * d); this.cv.height = Math.round(r.height * d); this.draw(); }
  draw() { if (!this.cv.width) return; const w = this.sway; drawCube(this.ctx, this.cv.width, this.cv.height, this.state, w ? { ...this, yaw: this.yaw + w[0], pitch: Math.max(-80, Math.min(80, this.pitch + w[1])) } : this); }
  // one still frame: state s with move m done by the fraction u, seen from a little to the side
  frame(s, m, u, sway) { this.state = s; this.sway = sway; this.turn = null; if (m) { const [k, n] = m, [ax, t, sg] = MV[k]; this.turn = [ax, t, sg * (n === 3 ? -1 : n) * Math.PI / 2 * u]; } this.draw(); }
  view(y, p) { this.glide = [y, p]; const step = () => { if (!this.glide) return; const dy = this.glide[0] - this.yaw, dp = this.glide[1] - this.pitch; if (Math.abs(dy) + Math.abs(dp) < 1) { [this.yaw, this.pitch] = this.glide; this.glide = null; this.draw(); return; } this.yaw += dy * .2; this.pitch += dp * .2; this.draw(); requestAnimationFrame(step); }; step(); }
  // animate one move from the current state; resolves when finished
  move(m, ms) { this.finish(); const [k, n] = m, [ax, t, sg] = MV[k], q = n === 3 ? -1 : n, total = sg * q * Math.PI / 2, dur = Math.max(1, ms * (n === 2 ? 1.45 : 1)); let t0 = null;
    return new Promise(res => { this.end = () => { cancelAnimationFrame(this.raf); this.turn = null; this.end = null; apply(this.state, [m]); this.draw(); res(); };
      const f = now => { if (t0 === null) t0 = now; const u = Math.min(1, (now - t0) / dur), e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2; if (u >= 1) return this.end(); this.turn = [ax, t, total * e]; this.draw(); this.raf = requestAnimationFrame(f); };
      this.raf = requestAnimationFrame(f); }); }
  finish() { if (this.end) this.end(); }
  set(s) { this.finish(); this.turn = null; this.sway = null; this.state = s; this.draw(); }
  destroy() { cancelAnimationFrame(this.raf); this.end = null; this.glide = null; this.ro.disconnect(); }
}
