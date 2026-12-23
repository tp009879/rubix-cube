// Sticker-based 3x3 simulator, reused from Cube Timer. x=right, y=up, z=front.
const FACES = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
function solved() {
  const s = [];
  for (const f in FACES) {
    const n = FACES[f];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const p = n[0] ? [n[0], a, b] : n[1] ? [a, n[1], b] : [a, b, n[2]];
      s.push({ p, n: [...n], c: f, h: p });   // h = home cubie, so a piece can always be identified
    }
  }
  return s;
}
// rotate v by sg*90deg about axis (0=x,1=y,2=z); +1 = counterclockwise seen from the + end
function rot(v, ax, sg) {
  const [x, y, z] = v;
  if (ax === 0) return [x, -sg * z, sg * y];
  if (ax === 1) return [sg * z, y, -sg * x];
  return [-sg * y, sg * x, z];
}
const MV = {
  R: [0, v => v === 1, -1], L: [0, v => v === -1, 1], U: [1, v => v === 1, -1], D: [1, v => v === -1, 1],
  F: [2, v => v === 1, -1], B: [2, v => v === -1, 1],
  M: [0, v => v === 0, 1], E: [1, v => v === 0, 1], S: [2, v => v === 0, -1],
  r: [0, v => v >= 0, -1], l: [0, v => v <= 0, 1], u: [1, v => v >= 0, -1], d: [1, v => v <= 0, 1],
  f: [2, v => v >= 0, -1], b: [2, v => v <= 0, 1],
  x: [0, () => true, -1], y: [1, () => true, -1], z: [2, () => true, -1]
};
function parse(alg) {
  return alg.replace(/[()]/g, ' ').trim().split(/\s+/).filter(Boolean).map(t => {
    const m = t.match(/^([RLUDFBMESrludfbxyz])(w?)(2?)('?)$/);
    if (!m) throw new Error('bad move ' + t);
    let k = m[1]; if (m[2]) k = k.toLowerCase();
    let n = m[3] ? 2 : 1; if (m[4]) n = m[3] ? 2 : 3;
    return [k, n];
  });
}
function apply(s, alg) {
  for (const [k, n] of (typeof alg === 'string' ? parse(alg) : alg)) {
    const [ax, t, sg] = MV[k];
    for (let i = 0; i < n; i++) for (const st of s) if (t(st.p[ax])) { st.p = rot(st.p, ax, sg); st.n = rot(st.n, ax, sg); }
  }
  return s;
}
const fmt = mv => mv.map(([k, n]) => k + (n === 2 ? '2' : n === 3 ? "'" : '')).join(' ');
const invert = alg => fmt(parse(alg).reverse().map(([k, n]) => [k, (4 - n) % 4]));
function simp(mv) { const o = []; for (const [k, n] of mv) { const l = o[o.length - 1]; if (l && l[0] === k) { l[1] = (l[1] + n) % 4; if (!l[1]) o.pop(); } else o.push([k, n % 4]); } return o.filter(m => m[1]); }
const clone = s => s.map(x => ({ p: [...x.p], n: [...x.n], c: x.c, h: x.h }));
const eq = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const kind = h => Math.abs(h[0]) + Math.abs(h[1]) + Math.abs(h[2]);   // 1 centre, 2 edge, 3 corner
// centre normal for each colour, so checks work even if the alg leaves the cube rotated
function centers(s) { const o = {}; for (const st of s) if (kind(st.h) === 1) o[st.c] = st.n; return o; }
function pieceSolved(s, h) {
  const ct = centers(s);
  const want = [0, 1, 2].map(i => ['RL', 'UD', 'FB'].reduce((v, pr, a) => v + (h[a] ? ct[pr[h[a] > 0 ? 0 : 1]][i] : 0), 0));
  return s.every(st => !eq(st.h, h) || (eq(st.n, ct[st.c]) && eq(st.p, want)));
}
const CROSS = [[0, -1, 1], [1, -1, 0], [0, -1, -1], [-1, -1, 0]];
const SLOTS = { FR: [[1, -1, 1], [1, 0, 1]], FL: [[-1, -1, 1], [-1, 0, 1]], BR: [[1, -1, -1], [1, 0, -1]], BL: [[-1, -1, -1], [-1, 0, -1]] };
const crossOK = s => CROSS.every(h => pieceSolved(s, h));
const slotOK = (s, k) => SLOTS[k].every(h => pieceSolved(s, h));
const f2lOK = s => crossOK(s) && Object.keys(SLOTS).every(k => slotOK(s, k));
const topOriented = (s, k) => { const u = centers(s).U; return s.every(st => st.c !== 'U' || (k && kind(st.h) !== k) || eq(st.n, u)); };
// solved up to a final turn of the top layer
function llSolved(s, k) { for (let i = 0; i < 4; i++) { const c = clone(s); if (i) apply(c, [['U', i]]); if (c.every(st => st.h[1] !== 1 || (k && kind(st.h) !== k && kind(st.h) !== 1) || pieceSolved(c, st.h))) return true; } return false; }
// mirror / turn an alg into another slot
const MIR = {
  FR: m => m,
  FL: ([k, n]) => [{ R: 'L', L: 'R', r: 'l', l: 'r' }[k] || k, k === 'x' || k === 'M' ? n : (4 - n) % 4],
  BR: ([k, n]) => [{ F: 'B', B: 'F', f: 'b', b: 'f' }[k] || k, k === 'z' || k === 'S' ? n : (4 - n) % 4],
  BL: ([k, n]) => [{ F: 'B', B: 'F', f: 'b', b: 'f', R: 'L', L: 'R', r: 'l', l: 'r' }[k] || k, 'xzMS'.includes(k) ? (4 - n) % 4 : n]
};
const toSlot = (alg, slot) => slot === 'FR' ? alg : fmt(parse(alg).map(MIR[slot]));
function scramble(len = 20) {
  const fs = 'UDRLFB', axis = { U: 0, D: 0, R: 1, L: 1, F: 2, B: 2 }, out = [];
  while (out.length < len) {
    const f = fs[Math.random() * 6 | 0], a = out[out.length - 1], b = out[out.length - 2];
    if (a && a[0] === f) continue;
    if (a && b && axis[a[0]] === axis[f] && axis[b[0]] === axis[f]) continue;
    out.push(f + ['', "'", '2'][Math.random() * 3 | 0]);
  }
  return out.join(' ');
}
// rewrite a setup without whole-cube turns, ending with the colours held exactly as the alg starts
function derotate(alg) {
  const out = [], turns = parse(alg).filter(m => 'xyz'.includes(m[0])).reverse().map(([k, n]) => [k, 4 - n]);
  for (const [k, n] of parse(alg)) {
    if ('xyz'.includes(k)) { turns.push([k, n]); continue; }
    const slice = { M: 'L', E: 'D', S: 'F' }[k];
    let v = FACES[slice || k.toUpperCase()];
    for (const [r, m] of [...turns].reverse()) for (let i = 0; i < (4 - m) % 4; i++) v = rot(v, MV[r][0], MV[r][2]);
    const f = Object.keys(FACES).find(q => eq(FACES[q], v));
    if (slice) { const same = { L: 'M', D: 'E', F: 'S' }[f]; out.push(same ? [same, n] : [{ R: 'M', U: 'E', B: 'S' }[f], (4 - n) % 4]); }
    else out.push([k === k.toUpperCase() ? f : f.toLowerCase(), n]);
  }
  return fmt(simp(out));
}
