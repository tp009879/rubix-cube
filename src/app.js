const TIMER_URL = 'https://claude.ai/artifact/9oQACuvvovf8tKZUK4hNDk';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rnd = n => Math.random() * n | 0, pick = a => a[rnd(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ymd = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

/* ---------- saved progress ---------- */
const KEY = 'cubecoach.v1';
const fresh = () => ({ v: 1, u: 0, cross: 'W', speed: 0, auto: true, insp: true, beat: 50, sound: false, mix: true, slot: 'FR', goal: 20, placed: 0, place: { step: 0 }, pass: {}, tests: {}, cs: {}, read: {}, peek: {}, base: { solve: 38, f2l: 28 }, days: [], today: null, homeTip: 1, solves: [], del: [] });
let S = fresh();
try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === 1) S = Object.assign(fresh(), j); } catch (e) {}
const local = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
function save() { S.u = Date.now(); local(); pushDoc(); }

/* ---------- account sync, private to the viewer ---------- */
let DB = null, BASE = '', solvesReady = false, docReady = false, docBusy = false, docT = 0; const busy = new Set();
let syncMsg = 'Saved on this device only';
const setSync = t => { syncMsg = t; const e = $('#sync'); if (e) e.textContent = t; };
const progress = () => { const { solves, del, draft, ...rest } = S; return rest; };
function pushDoc() {
  if (!DB || !docReady) return; clearTimeout(docT);
  docT = setTimeout(function go() { if (docBusy) { docT = setTimeout(go, 400); return; } docBusy = true; const u = S.u;
    DB.doc(BASE + '/coach').set({ u, j: JSON.stringify(progress()) }).then(() => setSync('Saved to your account')).catch(() => setSync('Saved on this device. Account save will retry.')).finally(() => { docBusy = false; }); }, 700);
}
const cleanSolve = s => { const o = { id: s.id, t: s.t, pen: s.pen, at: s.at, scr: s.scr || '' }; if (s.sp) o.sp = s.sp; if (s.imp) o.imp = 1; return o; };
function flush() {
  if (!DB || !solvesReady) return;
  for (const s of S.solves) if (!s.sy && !busy.has(s.id)) { busy.add(s.id); DB.doc(BASE + '/lists/solves/' + s.id).set(cleanSolve(s)).then(() => { s.sy = 1; local(); }).catch(() => {}).finally(() => busy.delete(s.id)); }
  for (const id of [...S.del]) if (!busy.has('d' + id)) { busy.add('d' + id); DB.doc(BASE + '/lists/solves/' + id).delete().then(() => { S.del = S.del.filter(x => x !== id); local(); }).catch(() => {}).finally(() => busy.delete('d' + id)); }
}
const okSolve = v => v && typeof v.id === 'string' && Number.isFinite(v.t) && Number.isFinite(v.at);
function normSolve(v) { return { id: v.id, t: +v.t, pen: [0, 2000, -1].includes(v.pen) ? v.pen : 0, at: +v.at, scr: String(v.scr || ''), ...(Array.isArray(v.sp) && v.sp.length === 3 && v.sp.every(Number.isFinite) ? { sp: v.sp.map(Number) } : {}), ...(v.imp ? { imp: 1 } : {}) }; }
function mergeSolves(snap) {
  const cache = !!(snap.metadata && snap.metadata.fromCache), srv = new Map();
  for (const d of snap.docs) { const v = d.data(); if (okSolve(v)) srv.set(v.id, { ...normSolve(v), sy: 1 }); }
  const del = new Set(S.del), loc = new Map(S.solves.map(s => [s.id, s])), out = [];
  for (const [id, v] of srv) { if (del.has(id)) continue; const l = loc.get(id); out.push(l && !l.sy ? l : v); }
  for (const s of S.solves) if (!srv.has(s.id) && (!s.sy || cache)) out.push(s);
  S.solves = out.sort((a, b) => a.at - b.at); local(); if (!cache) solvesReady = true; soft(); flush();
}
function mergeDoc(snap) {
  const cache = !!(snap.metadata && snap.metadata.fromCache), v = snap.exists ? snap.data() : null;
  let j = null; try { j = v && JSON.parse(v.j); if (!j || j.v !== 1) j = null; } catch (e) {}
  // first answer from the account on a device that has only just been set up: keep the account's progress
  const early = j && j.placed && !docReady && !cache && !S.redo && (!S.placed || S.placed > j.placed);
  if (early && S.u >= (v.u || 0)) { const l = S; j = { ...j, u: Date.now(), cs: { ...l.cs, ...j.cs }, pass: { ...l.pass, ...j.pass }, days: [...new Set([...(j.days || []), ...l.days])].sort() }; for (const k in l.cs) if (j.cs[k].n < l.cs[k].n) j.cs[k] = l.cs[k]; }
  if (j && (early || (v.u || 0) > S.u)) { { { const was = S.placed; S = Object.assign(fresh(), j, { solves: S.solves, del: S.del }); local(); SC = schemeFor(S.cross); if (!was && S.placed && curV && curV.v === 'start') go('today'); else soft(); } } }
  if (!cache) { docReady = true; if (S.u > ((v && v.u) || 0)) pushDoc(); }
}
(async () => {
  try {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; DB = db; BASE = 'data/users/' + id; setSync('Checking your account…');
    const to = setTimeout(() => setSync('Saved on this device only'), 10000);
    db.doc(BASE + '/coach').onSnapshot(s => { clearTimeout(to); mergeDoc(s); setSync('Saved to your account'); }, () => { clearTimeout(to); setSync('Saved on this device only'); });
    db.collection(BASE + '/lists/solves').onSnapshot(mergeSolves, () => {});
  } catch (e) {}
})();

/* ---------- colours and words ---------- */
let SC = schemeFor(S.cross);
const cn = f => COLNAME[SC[f]];
const cap = s => s[0].toUpperCase() + s.slice(1);
function say(t) { return t.replace(/\{([CTFRLB])\}/g, (m, k, i) => { const w = cn(k === 'C' ? 'D' : k === 'T' ? 'U' : k); return i === 0 || /[.?!] $/.test(t.slice(0, i)) ? cap(w) : w; }); }
const holdHint = (extra = '') => `<div class="hold"><span><i style="background:${REAL[SC.D]}"></i>${cap(cn('D'))} on the bottom</span><span><i style="background:${REAL[SC.F]}"></i>${cap(cn('F'))} in front</span>${extra}</div>`;

/* ---------- cases ---------- */
const CASES = [], BY = {}; { const alias = {}; const slug = s => s.replace(/[{}()]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  for (const sk in SETS) for (const [group, cs] of SETS[sk].groups) for (const [name, alg, why, x] of cs) {
    const set = SETS[sk], c = { sk, group, name, alg, why, kind: set.kind, only: set.only, x: typeof x === 'object' ? x : {}, slot: typeof x === 'string' ? x : 'FR' };
    c.id = sk === 'f2l' || sk === 'oll' ? slug(name) : sk + '-' + slug(name);
    const flat = fmt(parse(alg)); c.stat = c.kind === 'oll' || c.kind === 'pll' ? (alias[flat] = alias[flat] || c.id) : c.id;
    CASES.push(c); BY[c.id] = c; } }
const inSets = k => CASES.filter(c => k.includes(c.sk));
const status = c => { const r = S.cs[c.stat]; return !r ? 0 : r.b >= 3 ? 2 : 1; };
const STW = ['New', 'Learning', 'Known'];
function mark(c, ok, ms) { const r = S.cs[c.stat] = S.cs[c.stat] || { b: 0, n: 0, m: 0, t: [] }; r.n++; if (ok) r.b = Math.min(5, r.b + 1); else { r.b = Math.max(0, r.b - 2); r.m++; } if (ms) r.t = [...(r.t || []), ms].slice(-5); r.at = Date.now(); save(); }
// missed cases weigh more until they are answered right several times
const weight = c => { const r = S.cs[c.stat]; return r ? .6 + (5 - r.b) * .7 + (r.b < 4 ? Math.min(4, r.m) * .9 : 0) : 2; };
function choose(list, avoid) { const l = list.length > 1 ? list.filter(c => c.id !== avoid) : list; let t = l.reduce((a, c) => a + weight(c), 0) * Math.random(); for (const c of l) if ((t -= weight(c)) <= 0) return c; return l[l.length - 1]; }
const learning = sets => { const all = inSets(sets), l = all.filter(c => status(c)); return l.length >= 3 ? l : all.slice(0, Math.max(4, l.length + 3)); };
function setupList(c, slot = 'FR') {
  if (c.kind === 'cross') return [invert(c.alg)];
  if (c.sk === 'basic') return SETUPS['basic:' + c.name.replace(/front left|back right|back left/, 'front right')].map(s => toSlot(s, c.slot));
  if (c.kind === 'f2l') return SETUPS['f2l:' + c.name].map(s => toSlot(s, slot));
  return S.mix ? SETUPS[c.sk + ':' + c.name] : ['', 'U', "U'", 'U2'].map(a => fmt(simp(parse(derotate(invert(c.alg)) + ' ' + a))));
}

/* ---------- what to light up on the cube ---------- */
const eqAny = (l, h) => l.some(q => eq(q, h));
function displaced(alg) { let best = null; for (let b = 0; b < 4; b++) { const st = apply(apply(solved(), b ? [['U', b]] : []), derotate(invert(alg))); const hs = st.filter(x => x.h[1] === 1 && kind(x.h) > 1).map(x => x.h).filter((h, i, a) => a.findIndex(q => eq(q, h)) === i).filter(h => !pieceSolved(st, h)); if (!best || hs.length < best.hs.length) best = { hs, st }; } return best; }
function lookFor(k, o = {}) {
  if (k === 'cross') { const need = CROSS.filter(h => !pieceSolved(o.st0, h)); return s => kind(s.h) === 1 ? 2 : eqAny(need, s.h) ? 3 : eqAny(CROSS, s.h) ? 2 : 0; }
  if (k === 'f2l') { const f = (o.slot === 'two' ? ['FR', 'FL'] : [o.slot || 'FR']).flatMap(q => SLOTS[q]); return s => eqAny(f, s.h) ? 3 : kind(s.h) === 1 ? 2 : s.h[1] === 1 ? 0 : 1; }
  if (k === 'oll') { const up = centers(o.st0).U, bad = o.st0.filter(s => s.c === 'U' && kind(s.h) > 1 && !eq(s.n, up)).map(s => s.h); return s => s.h[1] !== 1 ? 1 : s.c !== 'U' ? 0 : kind(s.h) === 1 ? 2 : o.only === 'edges' && kind(s.h) === 3 ? 0 : eqAny(bad, s.h) ? 3 : 2; }
  if (k === 'pll') { const hs = displaced(o.alg).hs.filter(h => o.only !== 'corners' || kind(h) === 3); return s => s.h[1] !== 1 ? 1 : o.only === 'corners' && kind(s.h) === 2 ? 0 : eqAny(hs, s.h) ? 3 : 2; }
  if (k === 'track') return s => eq(s.h, o.ring || [-1, 1, 1]) ? 3 : 1;
  return () => 2;
}
const VIEWS = { FR: [-34, 27], FL: [34, 27], BR: [-68, 30], BL: [68, 30], two: [-4, 34] };
const viewFor = (k, slot) => k === 'cross' ? [-34, 18] : k === 'oll' || k === 'pll' ? [-28, 42] : VIEWS[slot || 'FR'];

/* ---------- top-down diagrams ---------- */
function diag(st, k, only, arrows, alg) {
  const TC = f => REAL[SC[f]], cx = x => 50 + 24 * x, top = st.filter(s => s.p[1] === 1), n1 = p => Math.abs(p[0]) + Math.abs(p[2]);
  const mask = p => (only === 'edges' && n1(p) === 2) || (only === 'corners' && n1(p) === 1); let h = '<rect x="1" y="1" width="98" height="98" rx="12" fill="#17171c"/>';
  for (const s of top) { const [x, , z] = s.p, [nx, ny, nz] = s.n; let f = k === 'oll' ? (s.c === 'U' && !mask(s.p) ? TC('U') : ny ? '#55565f' : null) : mask(s.p) && !ny ? '#55565f' : TC(s.c); if (!f) continue;
    h += ny ? `<rect x="${cx(x) - 11}" y="${cx(z) - 11}" width="22" height="22" rx="4" fill="${f}"/>` : nz ? `<rect x="${cx(x) - 10}" y="${nz < 0 ? 3 : 89}" width="20" height="8" rx="2.5" fill="${f}"/>` : `<rect x="${nx < 0 ? 3 : 89}" y="${cx(z) - 10}" width="8" height="20" rx="2.5" fill="${f}"/>`; }
  if (arrows && k === 'pll') { const seen = {}, ct = centers(st); for (const s of top) { const q = s.p.join(), n = ct[s.c]; (seen[q] = seen[q] || { p: s.p, h: [0, 0, 0] }).h = seen[q].h.map((v, i) => v + n[i]); }
    for (const q in seen) { const { p, h: g } = seen[q]; if (mask(p) || (p[0] === g[0] && p[2] === g[2])) continue; let a = cx(p[0]), b = cx(p[2]), c = cx(g[0]), d = cx(g[2]); const dx = c - a, dy = d - b, L = Math.hypot(dx, dy), ox = -dy / L * 2.2, oy = dx / L * 2.2, u = dx / L, v = dy / L; a += ox + u * 5; b += oy + v * 5; c += ox - u * 6; d += oy - v * 6;
      const tip = `${c + u * 5},${d + v * 5} ${c - v * 3.6},${d + u * 3.6} ${c + v * 3.6},${d - u * 3.6}`; h += `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}" stroke="#111" stroke-width="2.8" stroke-linecap="round"/><polygon points="${tip}" fill="#111"/>`; } }
  return `<svg class="dg" viewBox="0 0 100 100" role="img" aria-label="Top view of the case">${h}</svg>`;
}
const caseState = c => c.kind === 'pll' ? clone(displaced(c.alg).st) : apply(solved(), derotate(invert(c.alg)));
const isLL = c => c.kind === 'oll' || c.kind === 'pll';
const thumb = c => isLL(c) ? diag(caseState(c), c.kind, c.only, true) : `<canvas data-th="${c.id}" width="220" height="220" aria-hidden="true"></canvas>`;
function paintThumbs(root) { for (const cv of $$('canvas[data-th]', root)) { const c = BY[cv.dataset.th], st = caseState(c), [yaw, pitch] = viewFor(c.kind, c.slot); drawCube(cv.getContext('2d'), 220, 220, st, { yaw, pitch, scheme: SC, look: lookFor(c.kind, { st0: st, slot: c.slot }), zoom: .98 }); } }
const SIDE = { F: 'in front', R: 'on the right', B: 'at the back', L: 'on the left' };
function pllClues(c) { // read off the simulator, so the hint is always true for the picture
  const st = caseState(c), row = f => { const r = st.filter(s => s.p[1] === 1 && eq(s.n, FACES[f])); const ax = f === 'F' || f === 'B' ? 0 : 2; return r.sort((a, b) => a.p[ax] - b.p[ax]).map(s => s.c); }, o = { solid: [], head: [], block: [] };
  for (const f of 'FRBL') { const [a, b, d] = row(f); if (a === b && b === d) o.solid.push(f); else if (a === d) o.head.push(f); else if (a === b || b === d) o.block.push(f); }
  const j = l => l.map(f => SIDE[f]).join(', ').replace(/, ([^,]*)$/, ' and $1'), t = [];
  if (o.solid.length) t.push(`Solid bar: hold it ${j(o.solid)}.`); if (o.head.length === 4) t.push('Headlights on all four sides.'); else if (o.head.length) t.push(`Headlights: hold them ${j(o.head)}.`); if (o.block.length) t.push(`Matching corner and edge ${j(o.block)}.`); if (!t.length) t.push('No bar, no headlights and no blocks on any side.');
  return t.join(' ');
}
const rate = c => { if (c.sk === 'pll') return { E: '1 in 36', Z: '1 in 36', Na: '1 in 72', Nb: '1 in 72', H: '1 in 72' }[c.name] || '1 in 18'; return ''; };
function pairJoined(st, slot) { const [ch, eh] = SLOTS[slot], co = st.filter(s => eq(s.h, ch)), ed = st.filter(s => eq(s.h, eh)), D = co.find(s => s.c === 'D'); return eq(D.n, D.p.map((v, i) => v - ed[0].p[i])) && ed.every(e => eq(e.n, co.find(q => q.c === e.c).n)); }

/* ---------- icons ---------- */
const I = (d, f) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = { play: I('<path d="M7 4.5v15l12-7.5z"/>', 1), pause: I('<path d="M8 5v14M16 5v14"/>'), prev: I('<path d="M15 5l-7 7 7 7"/>'), next: I('<path d="M9 5l7 7-7 7"/>'), reset: I('<path d="M4 4v6h6M5 15a8 8 0 1 0 1.5-8L4 10"/>'), x: I('<path d="M6 6l12 12M18 6L6 18"/>') };

/* ---------- the short video: the case, each move slowly with its finger trick, then full speed ---------- */
const VTALK = { cross: 'The ringed edges are not home yet', f2l: 'Watch the ringed pair', oll: 'The ringed pieces still need turning', pll: 'The ringed pieces are in the wrong place', track: 'Follow the ringed corner' };
const VRATE = [1, 1.4, 2], calm = matchMedia('(prefers-reduced-motion:reduce)');
function clip(alg, mv, groups) {
  const talk = fingerMoves(alg).flatMap(g => g.t), ends = new Set(); let q = 0; for (const g of groups) ends.add((q += g.length) - 1);
  const s = []; let len = 0; const add = (d, k, j, m, say) => { s.push({ at: len, d, k, j, m, say }); len += d; };
  add(2000, 'intro', 0); mv.forEach((m, j) => { add(m[1] === 2 ? 860 : 640, 'slow', j, m, talk[j]); add(ends.has(j) ? 480 : 240, 'gap', j + 1, m, talk[j]); });
  add(1300, 'mid', mv.length); add(700, 'again', 0); mv.forEach((m, j) => add(m[1] === 2 ? 300 : 215, 'fast', j, m)); add(1100, 'end', mv.length);
  return { s, len };
}

/* ---------- player ---------- */
let bin = []; const onLeave = f => bin.push(f);
const SPEEDS = [['Slow', 950], ['Medium', 520], ['Fast', 230]];
function player(host, o) {
  const st0 = apply(solved(), o.setup || derotate(invert(o.alg))), groups = [], mv = []; let loose = null;
  const re = /\(([^)]*)\)|([^()\s]+)/g; let m; while ((m = re.exec(o.alg))) { const l = parse(m[1] || m[2]); if (m[1]) { groups.push(l); loose = null; } else { if (!loose) groups.push(loose = []); loose.push(...l); } } groups.forEach(g => mv.push(...g));
  let i = 0, playing = false, tok = 0, n = 0; const [y, p] = o.view || viewFor(o.k, o.slot);
  host.innerHTML = `<div class="mat"><canvas role="img" aria-label="3D cube. Drag to turn it."></canvas><div class="cap" aria-live="polite"></div><div class="views"><button data-w="b">Back</button><button data-w="u">${o.k === 'cross' ? 'Under' : 'Top'}</button><button data-w="r">Front</button><b class="mvbig" aria-hidden="true"></b></div>
      ${mv.length ? '<div class="vid"><p class="say" aria-hidden="true"></p><button data-v="1"></button><input type="range" min="0" max="1000" value="0" aria-label="Move through the video"></div>' : ''}</div>
    <div class="mv">${groups.map(g => `<span>${g.map(q => `<button data-i="${n++}" aria-label="Go to move ${n}">${fmt([q])}</button>`).join('')}</span>`).join('')}</div>
    <div class="ctl"><button data-a="reset" aria-label="Start over">${IC.reset}</button><button data-a="prev" aria-label="Step back">${IC.prev}</button><button data-a="play" class="go"></button><button data-a="next" aria-label="Step forward">${IC.next}</button></div>
    <div class="spd"><div class="seg" role="group" aria-label="Speed">${SPEEDS.map((s, q) => `<button data-s="${q}">${s[0]}</button>`).join('')}</div></div>`;
  const V = new CubeView($('canvas', host), { state: clone(st0), scheme: SC, shift: -.055, yaw: y, pitch: p, look: lookFor(o.k, { st0, alg: o.alg, slot: o.slot, only: o.only, ring: o.ring }) }); onLeave(() => { tok++; V.destroy(); });
  const joined = o.k === 'f2l' && o.slot !== 'two' ? (() => { const s = clone(st0), l = [pairJoined(s, o.slot || 'FR')]; for (const q of mv) { apply(s, [q]); l.push(pairJoined(s, o.slot || 'FR')); } let j = l.length - 1; while (j > 0 && l[j - 1]) j--; return j; })() : -1;
  const at = j => { const s = clone(st0); apply(s, mv.slice(0, j)); return s; };
  const film = clip(o.alg, mv, groups), states = [clone(st0)]; for (const q of mv) states.push(apply(clone(states[states.length - 1]), [q]));
  let vid = false, run = false, vt = 0, vs = film.s[0], vraf = 0, seen = false, held = false; const bar = $('.vid input', host);
  const words = () => { if (o.caption) return o.caption(i, mv.length); if (vid && vs.k === 'intro') return 'The case'; if (vid && vs.k === 'again') return 'Full speed'; if (!i) return 'Start'; if (o.k === 'cross') return CROSS.filter(h => pieceSolved(at(i), h)).length + ' of 4 edges right'; if (i === mv.length) return o.k === 'f2l' ? 'Pair is in' : 'Done'; if (joined >= 0) return i >= joined ? 'Pair joined' : 'Setting up'; return `Move ${i} of ${mv.length}`; };
  const paintVid = () => { if (!bar) return; const b = $('[data-v]', host), over = vid && !run && vt >= film.len; $('.vid', host).classList.toggle('on', vid);
    b.innerHTML = vid ? run ? IC.pause : over ? IC.reset : IC.play : `${IC.play}Watch video, ${Math.round(film.len / VRATE[S.speed] / 1000)} seconds`; b.setAttribute('aria-label', !vid ? 'Watch video' : run ? 'Pause the video' : over ? 'Watch the video again' : 'Go on with the video');
    $('.mvbig', host).textContent = vid && vs.m ? fmt([vs.m]) : ''; $('.say', host).textContent = !vid ? 'Slowly with finger tricks, then full speed' : vs.k === 'intro' ? VTALK[o.k] || 'Watch the whole cube' : vs.say ? cap(vs.say) : vs.k === 'mid' ? 'That was the slow pass' : vs.k === 'end' ? 'Now try it on your cube' : 'The same moves at full speed'; };
  const paint = () => { $('.cap', host).textContent = words(); paintVid(); $$('.mv button', host).forEach((b, q) => { b.className = q === i - 1 ? 'now' : q < i ? 'past' : ''; }); const b = $('[data-a=play]', host); b.innerHTML = playing || run ? IC.pause + 'Pause' : IC.play + (i >= mv.length ? 'Play again' : 'Play'); $('[data-a=prev]', host).disabled = i <= 0; $('[data-a=next]', host).disabled = i >= mv.length; $$('[data-s]', host).forEach(q => q.classList.toggle('on', +q.dataset.s === S.speed)); };
  const ms = () => SPEEDS[S.speed][1], stop = () => { tok++; playing = false; V.finish(); if (vid) { vid = run = held = false; cancelAnimationFrame(vraf); V.set(at(i)); } };
  // every video frame is worked out from the time alone, so dragging the bar always shows the right cube
  const ease = u => u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2;
  const seek = t => { vt = Math.max(0, Math.min(film.len, t)); let a = film.s.length - 1; while (a && film.s[a].at > vt) a--; const g = film.s[a], u = Math.min(1, (vt - g.at) / g.d), turning = g.k === 'slow' || g.k === 'fast', hump = Math.sin(Math.PI * u), under = o.k === 'cross' ? -58 : 0;
    V.frame(states[g.j], turning ? g.m : null, ease(u), g.k === 'intro' ? [38 * Math.sin(2 * Math.PI * u) * hump, 0] : g.k === 'mid' ? [0, under * hump * hump] : g.k === 'end' ? [0, under * ease(Math.min(1, u * 1.6))] : null);
    bar.value = Math.round(vt / film.len * 1000); const now = turning ? g.j + 1 : g.j; if (g !== vs || now !== i) { vs = g; i = now; paint(); } };
  const pauseVid = () => { run = false; cancelAnimationFrame(vraf); paint(); };
  const openVid = () => { if (!vid) { stop(); vid = true; vt = 0; } V.glide = null; vs = null; seen = true; held = false; };
  const watch = () => { if (!bar) return; openVid(); if (vt >= film.len) vt = 0; run = true; seek(vt); let last = null; cancelAnimationFrame(vraf);
    const f = now => { if (!run) return; if (last !== null) seek(vt + Math.min(100, now - last) * VRATE[S.speed]); last = now; if (vt >= film.len) pauseVid(); else vraf = requestAnimationFrame(f); }; vraf = requestAnimationFrame(f); };
  if (bar) { bar.oninput = () => { const t = bar.value / 1000 * film.len; if (run) { run = false; cancelAnimationFrame(vraf); } openVid(); seek(t); };
    // starts by itself once it is on screen, and waits while it is scrolled away
    const io = new IntersectionObserver(l => { const r = l[l.length - 1].intersectionRatio; if (r < .3) { if (run) { pauseVid(); held = true; } } else if (r > .75 && (held || (!seen && !playing && S.auto && !calm.matches))) watch(); }, { threshold: [0, .3, .76, 1] });
    io.observe($('canvas', host)); onLeave(() => { io.disconnect(); run = false; cancelAnimationFrame(vraf); }); }
  const fwd = () => { const q = mv[i]; i++; const pr = V.move(q, ms()); paint(); return pr; };
  const play = async () => { stop(); if (i >= mv.length) { i = 0; V.set(clone(st0)); } playing = true; const my = ++tok; paint(); await sleep(150); while (my === tok && i < mv.length) { await fwd(); if (my !== tok) return; await sleep(ms() * .3); } if (my === tok) { playing = false; paint(); } };
  const jump = j => { stop(); i = j; V.set(at(j)); paint(); };
  host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !host.contains(b)) return; const d = b.dataset; seen = true;
    if (d.v || (d.a === 'play' && vid && vt < film.len)) { if (run) { pauseVid(); held = false; } else watch(); } else if (d.a === 'play') { if (playing) { stop(); paint(); } else play(); } else if (d.a === 'next') { stop(); if (i < mv.length) fwd(); } else if (d.a === 'prev') { stop(); if (i > 0) { i--; const [k, c] = mv[i]; V.move([k, (4 - c) % 4], ms()); paint(); } } else if (d.a === 'reset') jump(0);
    else if (d.i) jump(+d.i + 1); else if (d.s) { S.speed = +d.s; save(); paint(); } else if (d.w) V.view(...(d.w === 'r' ? [y, p] : d.w === 'b' ? [y + 180, p] : o.k === 'cross' ? [y, -40] : [y, 75])); });
  paint(); return { play, V, stop, watch };
}
const caseView = (host, c, slot) => player(host, { alg: slot && c.sk === 'f2l' ? toSlot(c.alg, slot) : c.alg, k: c.kind, slot: c.sk === 'f2l' ? slot || 'FR' : c.slot, only: c.only });

/* ---------- times ---------- */
const eff = s => s.pen === -1 ? Infinity : s.t + s.pen;
function ft(ms, d = 2) { if (ms == null) return '–'; if (ms === Infinity) return 'DNF'; const cs = Math.floor(ms / 10), m = Math.floor(cs / 6000), r = cs % 6000, x = (r / 100).toFixed(d); return m ? m + ':' + (r < 1000 ? '0' : '') + x : x; }
const fsv = s => s.pen === -1 ? 'DNF' : ft(eff(s)) + (s.pen ? '+' : '');
function avgOf(a) { const n = a.length, v = a.map(eff).sort((x, y) => x - y), k = n <= 12 ? 1 : Math.ceil(n * .05), mid = v.slice(k, n - k); return mid.includes(Infinity) ? Infinity : mid.reduce((s, x) => s + x, 0) / mid.length; }
const ao = (l, n) => l.length < n ? null : avgOf(l.slice(-n));
const split = () => S.solves.filter(s => s.sp && s.pen !== -1);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
function pace() { // current level: recent split solves, else the starting numbers
  const l = split().slice(-12); if (l.length >= 5) return { real: l.length, cross: mean(l.map(s => s.sp[0])) / 1000, f2l: mean(l.map(s => s.sp[1])) / 1000, ll: mean(l.map(s => s.sp[2])) / 1000 };
  const rest = Math.max(4, S.base.solve - S.base.f2l); return { real: 0, cross: rest * .4, f2l: S.base.f2l, ll: rest * .6 };
}
const level = () => { const a = ao(S.solves, 5); return a && a !== Infinity ? a / 1000 : S.base.solve; };
const nextGoal = () => { const l = level(); return l <= 20 ? Math.max(5, Math.floor((l - .01) / 1) || 5) : Math.max(20, Math.ceil(l / 5 - 1) * 5); };
function targets() { const g = nextGoal() - .5, q = g / 19.5; return { cross: TARGET.cross * q, f2l: TARGET.f2l * q, ll: TARGET.ll * q }; }
const PN = { cross: 'Cross', f2l: 'F2L', ll: 'Last layer' };
function slowest() { const p = pace(), t = targets(); return ['cross', 'f2l', 'll'].map(k => ({ k, over: p[k] - t[k], v: p[k], t: t[k] })).sort((a, b) => b.over - a.over)[0]; }

/* ---------- path ---------- */
const LIVE = STAGES.filter(s => s.n <= READY), stageOf = n => LIVE.find(s => s.n === +n);
const passed = n => !!S.pass[n];
const current = () => LIVE.find(s => !passed(s.n) && !s.optional) || LIVE.find(s => !passed(s.n)) || LIVE[LIVE.length - 1];
const allTests = LIVE.flatMap(s => s.tests.map(t => ({ ...t, stage: s })));
function testState(t) { if (t.kind === 'auto') { const l = split().slice(-5), v = l.length === 5 ? mean(l.map(s => s.sp[1])) : null; return { r: [], hit: v !== null && v <= 15000 ? 1 : 0, ok: v !== null && v <= 15000, v, have: l.length }; } const r = S.tests[t.id] || []; const hit = r.filter(Boolean).length; return { r, hit, ok: hit >= t.k }; }
function testResult(t, ok) { S.tests[t.id] = [...(S.tests[t.id] || []), ok ? 1 : 0].slice(-t.n); checkPass(t.stage || stageOf(parseInt(t.id))); save(); }
function checkPass(s) { if (s && !passed(s.n) && s.tests.every(t => testState(t).ok)) { S.pass[s.n] = { at: Date.now(), how: 'test' }; S.today = S.today && { ...S.today, stale: 1 }; save(); return true; } return false; }
const dots = t => { const { r } = testState(t); return `<div class="dots" role="img" aria-label="${r.filter(Boolean).length} passed of the last ${r.length} tries">${Array.from({ length: t.n }, (_, i) => r[i] === undefined ? '<i></i>' : r[i] ? '<i class="y">✓</i>' : '<i class="x">✕</i>').join('')}</div>`; };
function testLine(t) { const x = testState(t); if (t.kind === 'auto') return x.v == null ? `${x.have} of 5 timed solves so far.` : `Your average is ${ft(x.v, 1)} s.`; return `${x.hit} of ${t.k} needed, from your last ${t.n} tries.`; }

/* ---------- a tap on a timer must never also press whatever appears under the finger ---------- */
let quiet = 0; const hush = () => { quiet = performance.now() + 380; };
document.addEventListener('click', e => { if (e.detail && performance.now() < quiet) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- router ---------- */
const app = $('#main'), VIEW = {};
const cur = () => { const h = decodeURIComponent(location.hash.slice(1)), m = h.match(/^([a-z]+)(?:-(.+))?$/); return m && VIEW[m[1]] ? { v: m[1], a: m[2] } : { v: S.placed ? 'today' : 'start' }; };
const go = h => { if (location.hash === '#' + h) show(); else location.hash = h; };
const TAB = { today: 'today', path: 'path', stage: 'path', lesson: 'path', case: 'path', drill: 'path', quiz: 'path', test: 'path', plan: 'path', times: 'times', solve: 'times', moves: 'moves' };
let curV = null;
function show() {
  for (const f of bin) { try { f(); } catch (e) {} } bin = []; document.body.classList.remove('full');
  let c = cur(); if (!S.placed && !['options', 'moves'].includes(c.v)) c = { v: 'start' }; curV = c;
  app.onclick = null; app.innerHTML = ''; app.scrollTop = 0; app.className = '';
  const r = VIEW[c.v](c.a) || {}; $('#title').textContent = r.title || 'Cube Coach'; const b = $('#back'); b.hidden = !r.back; b.onclick = () => go(r.back);
  $$('nav a').forEach(a => { const on = a.dataset.t === TAB[c.v]; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); }); $('nav').hidden = !S.placed; $('nav').style.display = S.placed ? '' : 'none';
  drawSess();
}
// redraw after sync, but never while something is being used
function soft() { SC = schemeFor(S.cross); if (curV && ['today', 'path', 'times'].includes(curV.v)) { const y = app.scrollTop; show(); app.scrollTop = y; } }
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); go(b.dataset.go); } });
window.addEventListener('hashchange', show);

/* ---------- today ---------- */
function plan() {
  const s = current(), slow = slowest(), known = CASES.filter(c => LIVE.some(l => l.sets.includes(c.sk)) && status(c)), steps = [];
  steps.push(known.length >= 4 ? { k: 'Warm-up', min: 3, t: 'Quiz on cases you have started', go: 'quiz-mix' } : s.n === 1 ? { k: 'Warm-up', min: 3, t: 'Easy crosses, 3 moves or fewer', go: 'drill-easy' } : { k: 'Warm-up', min: 3, t: 'Crosses with no clock pressure', go: 'drill-cross' });
  const page = S.read[s.n] || 0, nw = inSets(s.sets).find(c => !status(c));
  steps.push(page < s.lesson.length ? { k: 'One new thing', min: 5, t: 'Lesson: ' + say(s.lesson[page][0]), go: 'lesson-' + s.n } : nw ? { k: 'One new thing', min: 5, t: 'New case: ' + say(nw.name), go: 'case-' + nw.id, id: nw.id } : s.n === 5 ? { k: 'One new thing', min: 5, t: 'Track a piece through an insert', go: 'quiz-5' } : { k: 'One new thing', min: 5, t: s.n === 1 ? 'Enter a full cross plan before you move' : 'Your weakest cases, one more look', go: s.n === 1 ? 'plan' : 'quiz-' + s.n });
  const st = slow.k === 'cross' && s.n > 1 ? 1 : slow.k === 'll' && s.n > 5 ? Math.min(6, READY) : s.n;
  steps.push({ k: 'Drills', min: 7, t: st === 1 ? 'Planned crosses' : stageOf(st).title + ' drills', go: st === 1 ? 'drill-cross' : 'drill-' + st });
  steps.push({ k: '5 timed solves', min: 5, t: 'With cross, F2L and last-layer splits', go: 'solve' });
  return { d: ymd(), stage: s.n, steps, done: [0, 0, 0, 0], n0: S.solves.length };
}
function today() { if (!S.today || S.today.d !== ymd() || (S.today.stale && !S.today.done.some(Boolean)) || S.today.steps.some(x => !VIEW[x.go.split('-')[0]] || (/^(stage|lesson|quiz|drill)-\d/.test(x.go) && !stageOf(x.go.split('-')[1])))) { S.today = plan(); local(); } return S.today; }
let sess = null, sessT = 0;
function startStep(i) { const t = today(); sess = { i, end: Date.now() + t.steps[i].min * 60000 }; clearInterval(sessT); sessT = setInterval(drawSess, 1000); go(t.steps[i].go); drawSess(); }
function drawSess() { const e = $('#sess'); if (!sess) { e.hidden = true; e.style.display = 'none'; return; } e.hidden = false; e.style.display = ''; const s = today().steps[sess.i], l = Math.max(0, Math.round((sess.end - Date.now()) / 1000)); $('span', e).textContent = s.k + ' · ' + (l ? Math.floor(l / 60) + ':' + String(l % 60).padStart(2, '0') + ' left' : 'time is up'); $('button', e).textContent = sess.i < 3 ? 'Done, next' : 'Finish'; }
function finishStep(jump) { const t = today(), i = sess.i; t.done[i] = 1; if (!S.days.includes(t.d)) S.days = [...S.days, t.d].slice(-400); sess = null; clearInterval(sessT); save(); const n = t.done.indexOf(0); if (jump && n >= 0) startStep(n); else go('today'); }
$('#sess button').onclick = () => finishStep(true);
VIEW.today = () => {
  const t = today(), s = current(), n = t.done.indexOf(0), all = n < 0, st = t.steps[1], cid = st.go.startsWith('case-') ? BY[st.go.slice(5)] : null, L = !cid && s.lesson[Math.min(S.read[s.n] || 0, s.lesson.length - 1)][2];
  app.innerHTML = `<div class="mat"><canvas role="img" aria-label="Cube showing today's new thing. Drag to turn it."></canvas><div class="cap">${esc(all ? 'Done for today' : cid ? 'New today: ' + say(cid.name) : 'Stage ' + s.n + ': ' + s.title)}</div></div><div class="pad">
    <h1>${all ? 'That is your 20 minutes.' : n ? 'Keep going' : 'Today: 20 minutes'}</h1><p class="mut">${all ? 'Come back tomorrow, or keep drilling from the Path tab.' : `Stage ${s.n}, ${s.title}. ${esc(s.goal)}`}</p>
    ${all ? '<button class="go wide" data-go="stage-' + s.n + '">Go to your stage</button>' : `<button class="go wide" id="startb">${n ? 'Continue with ' + t.steps[n].k.toLowerCase() : 'Start'}</button>`}
    <div style="margin-top:14px">${t.steps.map((x, i) => `<button class="li ${t.done[i] ? 'ok' : i === n ? 'cur' : ''}" data-step="${i}"><span class="n num">${t.done[i] ? '✓' : x.min}</span><div><b>${x.k}</b><small>${esc(x.t)}</small></div><span class="tag">${t.done[i] ? 'Done' : x.min + ' min'}</span></button>`).join('')}</div>
    ${S.homeTip ? `<div class="note"><p><b>Put this on your Home Screen</b></p><p class="sm">Open it like an app, with your progress carried over.</p><div class="row"><button class="go" data-go="home">Show me how</button><button id="noTip">Not now</button></div></div>` : ''}
    <p class="mut sm" style="margin-top:18px">${S.days.length ? `Practiced on ${S.days.length} day${S.days.length > 1 ? 's' : ''} so far.` : 'Your first practice day starts here.'} <span id="sync">${esc(syncMsg)}</span></p></div>`;
  const k = cid ? cid.kind : L.k, al = cid ? cid.alg : L.alg, st0 = al ? apply(solved(), derotate(invert(al))) : apply(solved(), L.setup), slot = cid ? cid.slot : L.slot, [y, p] = (L && L.v) || viewFor(k, slot);
  const V = new CubeView($('canvas', app), { state: all ? solved() : st0, scheme: SC, yaw: y, pitch: p, look: all ? () => 2 : lookFor(k, { st0, alg: al, slot, only: cid ? cid.only : L.only }) }); onLeave(() => V.destroy());
  if ($('#startb')) $('#startb').onclick = () => startStep(n); $$('[data-step]').forEach(b => b.onclick = () => startStep(+b.dataset.step)); if ($('#noTip')) $('#noTip').onclick = () => { S.homeTip = 0; save(); show(); };
  return {};
};
VIEW.home = () => { app.innerHTML = `<div class="pad"><h1>Add it to your Home Screen</h1><p class="mut">It takes under a minute, and you only do it once.</p>
  <ol class="st"><li>Copy the link below.</li><li>Open <b>Safari</b> and paste the link in the address bar. It has to be Safari, not the Claude app.</li><li>Sign in to Claude if it asks. The page is private to you.</li><li>Tap <b>Share</b>, the square with an arrow pointing up. If you do not see it, tap the <b>•••</b> button first.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Name it Cube Coach and tap <b>Add</b>.</li></ol>
  <p><code id="lnk" style="user-select:all;-webkit-user-select:all;word-break:break-all">${esc(SELF_URL)}</code></p><button class="go wide" id="cpl">Copy link</button>
  <div class="note"><p class="sm">The icon opens Cube Coach directly. Progress saves to your Claude account, so it shows up there too. The first time you open the icon, it may ask you to sign in again. Then give it a few seconds to load your progress.</p></div></div>`; $('#cpl').onclick = e => copy(SELF_URL, e.target, 'Copy link'); return { title: 'Home Screen', back: S.placed ? 'today' : 'start' }; };
async function copy(t, b, label) { try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Could not copy. Press and hold the text instead.'; } setTimeout(() => { b.textContent = label; }, 2500); }

/* ---------- path and stages ---------- */
VIEW.path = () => { const c = current(); app.innerHTML = `<div class="pad"><h1>Your path to sub-20</h1><p class="mut">Each stage ends with a test. Pass it and the next one opens.</p>${LIVE.map(s => { const ok = passed(s.n), me = s === c; const all = inSets(s.sets), kn = all.filter(x => status(x) === 2).length; return `<button class="li ${ok ? 'ok' : me ? 'cur' : ''}" data-go="stage-${s.n}"><span class="n">${ok ? '✓' : s.n}</span><div><b>${s.title}</b><small>${esc(s.goal)}</small>${all.length && (me || kn) ? `<div class="bar" style="margin-top:8px"><i style="width:${kn / all.length * 100}%"></i></div><small class="num">${kn} of ${all.length} known</small>` : ''}</div><span class="tag">${ok ? (S.pass[s.n].how === 'test' ? 'Passed' : 'Skipped') : me ? 'Now' : s.optional ? 'Optional' : ''}</span></button>`; }).join('')}
  <h2>Tools</h2><button class="li" data-go="plan"><span class="n">+</span><div><b>Check my cross plan</b><small>Type a whole cross before it moves, then watch it play.</small></div></button><button class="li" data-go="moves"><span class="n">R'</span><div><b>Move notation</b><small>What every letter means, shown on a cube.</small></div></button></div>`; return { title: 'Path' }; };
const grid = cs => `<div class="grid">${cs.map(c => `<button class="cs s${status(c)}" data-go="case-${c.id}">${thumb(c)}<span>${esc(say(c.name))}</span><i>${STW[status(c)]}</i></button>`).join('')}</div>`;
VIEW.stage = n => {
  const s = stageOf(n); if (!s) return VIEW.path(); const c = current(), ahead = !passed(s.n) && s.n > c.n, lv = level();
  const lock = ahead && !S.peek[s.n];
  const warn = s.optional && lv > 20 ? `<div class="note"><p><b>Not yet worth it</b></p><p class="sm">You are at about ${lv.toFixed(0)} seconds. Come back when you average close to 20. F2L and lookahead will save you more until then.</p></div>` : '';
  app.innerHTML = `<div class="pad"><h1>${s.title}</h1><p>${esc(s.goal)}</p>${warn}
  ${lock ? `<div class="note"><p><b>Pass stage ${c.n} first</b></p><p class="sm">${esc(c.tests[0].text)}</p></div><div class="stack"><button class="go" data-go="stage-${c.n}">Go to stage ${c.n}</button><button id="peek">Look around anyway</button></div>` : `
  <div class="stack"><button class="go" data-go="lesson-${s.n}">${(S.read[s.n] || 0) >= s.lesson.length ? 'Read the lesson again' : S.read[s.n] ? 'Continue the lesson' : 'Start the lesson'}</button>
  <div class="row"><button data-go="${s.n === 1 ? 'drill-cross' : 'drill-' + s.n}">Drill</button><button data-go="quiz-${s.n}">Quiz</button></div>
  ${s.n === 1 ? '<div class="row"><button data-go="drill-easy">Easy crosses</button><button data-go="drill-medium">Medium crosses</button></div><button data-go="plan">Check my cross plan</button>' : ''}${s.n === 5 ? '<button data-go="drill-two">Two-pair practice</button>' : ''}</div>`}
  <h2>The test</h2>${s.tests.map(t => `<div style="margin-bottom:18px">${t.name ? `<h3>${t.name}</h3>` : ''}<p>${esc(t.text)}</p>${t.kind === 'auto' ? '' : dots(t)}<p class="mut sm">${testLine(t)}</p>${t.kind === 'auto' ? '<button class="wide" data-go="solve">Do a timed solve</button>' : `<button class="${lock ? '' : 'go '}wide" data-go="test-${t.id}">${testState(t).r.length ? 'Continue the test' : lock ? 'Already know this? Take the test' : 'Take the test'}</button>`}</div>`).join('')}
  ${passed(s.n) ? `<p class="mut sm">${S.pass[s.n].how === 'test' ? 'You passed this stage.' : 'The placement check skipped this stage. You can still take the test.'}</p>` : ''}
  ${lock ? '' : inSets(s.sets).length ? s.sets.map(k => { const nm = SETS[k].groups.length === 1 && s.sets.length > 1; return SETS[k].groups.map(([g]) => `<h2>${esc(say(nm ? SETS[k].title : g))}</h2>${grid(CASES.filter(q => q.sk === k && q.group === g))}`).join(''); }).join('') : ''}</div>`;
  if ($('#peek')) $('#peek').onclick = () => { S.peek[s.n] = 1; save(); show(); }; paintThumbs(app);
  return { title: 'Stage ' + s.n, back: 'path' };
};
VIEW.lesson = n => {
  const s = stageOf(n); if (!s) return VIEW.path(); let i = Math.min(S.read[s.n] || 0, s.lesson.length - 1); if ((S.read[s.n] || 0) >= s.lesson.length) i = 0;
  const draw = () => { for (const f of bin) f(); bin = []; const [t, x, d] = s.lesson[i], last = i === s.lesson.length - 1; app.scrollTop = 0;
    app.innerHTML = `<div id="pl"></div><div class="pad"><p class="mut sm num">${i + 1} of ${s.lesson.length}</p><h1>${esc(say(t))}</h1><p style="font-size:19px">${esc(say(x))}</p><div class="row" style="flex-wrap:nowrap">${i ? '<button id="lp">Back</button>' : ''}<button class="go" id="ln">${last ? 'Finish lesson' : 'Next'}</button></div></div>`;
    const setup = d.setup || null, alg = d.solve ? CrossSolver.solve(apply(solved(), setup)) : d.alg; player($('#pl'), { alg, setup, k: d.k, slot: d.slot, only: d.only, view: d.v, ...(d.k === 'track' ? { ring: d.ring } : {}) });
    if ($('#lp')) $('#lp').onclick = () => { i--; draw(); }; $('#ln').onclick = () => { S.read[s.n] = Math.max(S.read[s.n] || 0, i + 1); save(); if (last) sess ? finishStep(true) : go('stage-' + s.n); else { i++; draw(); } }; };
  draw(); return { title: s.title + ' lesson', back: 'stage-' + s.n };
};
VIEW.case = id => {
  const c = BY[id]; if (!c) return VIEW.path(); const s = LIVE.find(q => q.sets.includes(c.sk)); if (!s) return VIEW.path(); let slot = 'FR'; const list = inSets(s.sets), at = list.indexOf(c), r = S.cs[c.stat];
  const draw = () => { for (const f of bin) f(); bin = []; const alg = c.sk === 'f2l' ? toSlot(c.alg, slot) : c.alg, chunks = c.sk === 'f2l' && slot !== 'FR' ? c.alg.replace(/\(([^)]*)\)|([^()\s]+)/g, (m, a, b) => a ? '(' + toSlot(a, slot) + ')' : toSlot(b, slot)) : alg;
    app.innerHTML = `<div id="pl"></div><div class="pad">${c.sk === 'f2l' ? `<div class="seg" role="group" aria-label="Slot">${[['FR', 'Front right'], ['FL', 'Front left'], ['BR', 'Back right'], ['BL', 'Back left']].map(([k, w]) => `<button data-sl="${k}" class="${k === slot ? 'on' : ''}">${w}</button>`).join('')}</div>` : ''}
      <h1>${esc(say(c.name))}</h1>${c.why ? `<p>${esc(say(c.why))}</p>` : ''}${c.sk === 'f2l' && slot !== 'FR' ? `<p class="mut sm">The words describe the front right slot. The moves above are the same idea turned into this slot.${/[Bb]/.test(alg) ? ' B turns are slow to reach. In a real solve, use this case in a front slot when you can choose.' : ''}</p>` : ''}
      ${c.kind === 'pll' && c.sk !== 'pc' ? `<h2>What to look for</h2><p>${esc(pllClues(c))}</p>` : ''}${rate(c) ? `<p class="mut sm">Comes up about ${rate(c)} solves.</p>` : ''}
      ${isLL(c) ? `<div style="max-width:170px">${thumb(c)}</div>` : ''}
      <h2>Finger tricks</h2><ul class="fi">${fingers(chunks).map(f => `<li><b>${esc(f.m)}</b>${esc(f.t)}</li>`).join('')}</ul>${c.x.grip ? `<p style="margin-top:12px">${esc(c.x.grip)}</p>` : c.kind === 'f2l' ? '<p style="margin-top:12px">Start with both thumbs on the front. Do not shift your grip until the pair is in.</p>' : ''}
      ${c.x.alt && slot === 'FR' ? `<h2>Another way</h2><p class="setup" style="font-size:21px">${esc(c.x.alt)}</p><p class="mut sm">Same case, checked the same way. Use whichever feels smoother.</p><button class="wide" id="aw">${IC.play}Watch this way</button>` : ''}
      <h2>Set it up on your cube</h2>${holdHint()}<p class="setup" id="su">${esc(setupList(c, slot)[0])}</p><p class="mut sm">${START[c.sk]}</p>
      <div class="stack"><button class="go" id="did">I can do it. Drill this one</button><button id="kn">${status(c) === 2 ? 'Known. Tap to put it back to Learning' : 'I already know this one'}</button></div>
      ${r ? `<p class="mut sm num" style="margin-top:12px">${STW[status(c)]}. Tried ${r.n} time${r.n > 1 ? 's' : ''}, missed ${r.m}.${r.t && r.t.length ? ` Recent average ${ft(mean(r.t))} s.` : ''}</p>` : ''}
      <div class="row" style="margin-top:20px;flex-wrap:nowrap"><button ${at ? `data-go="case-${list[at - 1].id}"` : 'disabled'}>Previous</button><button ${at < list.length - 1 ? `data-go="case-${list[at + 1].id}"` : 'disabled'}>Next case</button></div></div>`;
    const show1 = alg => player($('#pl'), { alg, k: c.kind, slot: c.sk === 'f2l' ? slot : c.slot, only: c.only }); let pl = show1(chunks), other = false;
    if ($('#aw')) $('#aw').onclick = () => { other = !other; pl.stop(); pl.V.destroy(); $('#pl').replaceWith($('#pl').cloneNode(false)); pl = show1(other ? c.x.alt : chunks); $('#aw').innerHTML = IC.play + (other ? 'Watch the main way' : 'Watch this way'); app.scrollTop = 0; pl.watch(); };
    $$('[data-sl]').forEach(b => b.onclick = () => { slot = b.dataset.sl; draw(); }); $('#did').onclick = () => { if (!status(c)) { S.cs[c.stat] = { b: 1, n: 0, m: 0, t: [] }; save(); } go('drill-' + c.id); }; $('#kn').onclick = () => { const q = S.cs[c.stat] || { n: 0, m: 0, t: [] }; q.b = status(c) === 2 ? 1 : 3; S.cs[c.stat] = q; save(); const y = app.scrollTop; draw(); app.scrollTop = y; }; };
  draw(); return { title: SETS[c.sk].title, back: 'stage-' + s.n };
};
const START = { cross: 'Start with the cross solved. The rest of the cube does not matter.', basic: 'Start with the first two layers solved. The top layer can be mixed.', f2l: 'Start with the first two layers solved. The top layer can be mixed.', eo: 'Start with the first two layers and the top cross solved.', oc: 'Start with the first two layers solved and the whole top one color.', pc: 'Start with the top corners in place and the whole top one color.', pe: 'Start from a solved cube. A turned top layer is fine.', pll: 'Start from a solved cube. A turned top layer is fine.', oll: 'Start with the first two layers solved and the whole top one color.' };

/* ---------- drills and tests ---------- */
VIEW.drill = a => { if (a === 'cross' || a === '1') return crossDrill('full'); if (a === 'easy' || a === 'medium') return crossDrill(a); if (a === '5') return slowDrill(); if (a === 'two') return slowDrill(null, 'two'); if (BY[a]) return caseDrill({ one: BY[a] }); const s = stageOf(a); return s && s.sets.length ? caseDrill({ stage: s }) : VIEW.path(); };
VIEW.test = id => { const t = allTests.find(q => q.id === id); if (!t || t.kind === 'auto') return VIEW.path(); return t.kind === 'cross' ? crossDrill('full', t) : t.kind === 'slow' ? slowDrill(t) : caseDrill({ stage: t.stage, test: t }); };
const testHead = t => { const x = testState(t); return `<div id="th">${dots(t)}<p class="mut sm">${testLine(t)}</p></div>`; };
function passBanner(t) { const s = t.stage; if (!testState(t).ok) return ''; const nx = LIVE.find(q => q.n === s.n + 1); return passed(s.n) ? `<div class="note"><p><b>Stage ${s.n} passed.</b></p><p class="sm">${nx ? `Next is ${nx.title}. ${esc(nx.goal)}` : 'That was the last stage here. Keep doing timed solves.'}</p>${nx ? `<button class="go wide" data-go="stage-${nx.n}">Go to ${nx.title}</button>` : ''}</div>` : `<div class="note"><p><b>This part is done.</b> The stage has one more part.</p><button class="go wide" data-go="stage-${s.n}">Back to the stage</button></div>`; }
function caseDrill({ stage, one, test }) {
  const sets = test ? test.sets : stage ? stage.sets : [one.sk]; let c, slot, setup, t0 = 0, raf = 0, ms = 0, st = 'wait', scope = 'learning', last = null; onLeave(() => cancelAnimationFrame(raf));
  const ll = ['eo', 'oc', 'pc', 'pe', 'pll', 'oll'].includes(sets[0]), f2 = sets[0] === 'f2l'; if (stage && !test && !inSets(sets).some(status)) scope = 'all';
  const next = () => { c = one || (test ? pick(inSets(sets).filter(q => inSets(sets).length < 2 || !last || q.id !== last)) : choose(scope === 'all' ? inSets(sets) : learning(sets), last)); last = c.id; slot = f2 ? test ? pick(['FR', 'FL']) : S.slot === 'any' ? pick(['FR', 'FL', 'BR', 'BL']) : S.slot : c.slot; const L = test && ll ? SETUPS[c.sk + ':' + c.name] : setupList(c, slot); setup = pick(L); st = 'wait'; draw(); };
  const pad = () => `<button class="tp" id="tp"><b class="num" id="tt">0.00</b><span id="tn">Tap when you start. Tap again when it is done.</span></button>`;
  const draw = () => { for (const f of bin.splice(1)) f(); app.scrollTop = 0;
    app.innerHTML = `<div class="pad">${test ? testHead(test) : ''}${!test && f2 ? `<div class="seg" role="group" aria-label="Slot">${[['FR', 'Front right'], ['FL', 'Front left'], ['BR', 'Back right'], ['BL', 'Back left'], ['any', 'Any']].map(([k, w]) => `<button data-sl="${k}" class="${S.slot === k ? 'on' : ''}">${w}</button>`).join('')}</div>` : ''}
      ${!test && ll ? `<div class="seg" role="group" aria-label="Setup type"><button data-mx="1" class="${S.mix ? 'on' : ''}">Long, hides the answer</button><button data-mx="0" class="${S.mix ? '' : 'on'}">Short</button></div>` : ''}
      ${!test && !one && inSets(sets).length > 8 ? `<div class="seg" role="group" aria-label="Which cases"><button data-sc="learning" class="${scope === 'learning' ? 'on' : ''}">Ones I'm learning</button><button data-sc="all" class="${scope === 'all' ? 'on' : ''}">All of them</button></div>` : ''}
      ${holdHint()}<p class="setup" id="su">${esc(setup)}</p><p class="mut sm">${START[c.sk]}${f2 || c.sk === 'basic' ? ` The pair belongs in the ${{ FR: 'front right', FL: 'front left', BR: 'back right', BL: 'back left' }[slot]} slot.` : ''}</p>${pad()}
      <div id="res"></div>${test ? `<p class="mut sm" style="margin-top:12px">To count, it must work the first time in ${test.sec} seconds or less, without looking it up.</p>` : '<div class="row" style="margin-top:12px"><button id="hint">Show the answer</button><button id="skip">Different one</button></div>'}</div>`;
    $$('[data-sl]').forEach(b => b.onclick = () => { S.slot = b.dataset.sl; save(); next(); }); $$('[data-mx]').forEach(b => b.onclick = () => { S.mix = b.dataset.mx === '1'; save(); next(); }); $$('[data-sc]').forEach(b => b.onclick = () => { scope = b.dataset.sc; next(); });
    if ($('#hint')) $('#hint').onclick = () => { if (st === 'run') { cancelAnimationFrame(raf); st = 'over'; } reveal(true); }; if ($('#skip')) $('#skip').onclick = next;
    $('#tp').onpointerdown = e => { e.preventDefault(); tap(); }; $('#tp').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } }; };
  const tap = () => { hush(); if (st === 'wait') { st = 'run'; t0 = performance.now(); $('#tp').classList.add('run'); $('#tn').textContent = 'Tap when it is done'; const f = () => { $('#tt').textContent = ft(performance.now() - t0); raf = requestAnimationFrame(f); }; f(); } else if (st === 'run') { ms = performance.now() - t0; if (ms < 250) return; cancelAnimationFrame(raf); st = 'over'; $('#tt').textContent = ft(ms); $('#tp').classList.remove('run'); $('#tn').textContent = test && ms > test.sec * 1000 ? `Over ${test.sec} seconds` : 'Stopped'; ask(); } };
  const ask = () => { $('#res').innerHTML = `<h2>Did it work the first time?</h2><div class="row" style="flex-wrap:nowrap"><button class="good" id="y">Yes</button><button class="bad" id="n">Missed it</button></div>`; $('#res').scrollIntoView({ block: 'end' }); $('#y').onclick = () => done(true); $('#n').onclick = () => done(false); };
  const done = ok => { const hit = ok && (!test || ms <= test.sec * 1000); mark(c, ok, ok ? ms : 0); if (test) testResult(test, hit); reveal(false, ok, hit); };
  const reveal = (hint, ok, hit) => { const t = $('#res'); if (test) $('#th').outerHTML = testHead(test); t.innerHTML = `${hint ? '' : `<h2>${test ? hit ? 'That counts.' : ok ? 'Right, but too slow to count.' : 'This one does not count.' : ok ? 'Good.' : 'It will come back sooner.'}</h2>`}${test ? passBanner(test) : ''}${hint ? '' : `<button class="go wide" id="nx">Next one</button>`}<h3>${esc(say(c.name))}</h3><p class="setup" style="font-size:22px">${esc(f2 ? toSlot(c.alg.replace(/[()]/g, ''), slot) : c.alg)}</p><p class="mut sm">Turn the top first if the case is facing another way.</p><div id="rp" style="margin:0 -16px"></div>`; if ($('#nx')) $('#nx').onclick = next; caseView($('#rp'), c, slot); if (!hint) $('#tp').style.display = 'none'; (hint ? $('h3', t) : t).scrollIntoView({ block: 'start' }); };
  next(); return { title: test ? 'Test' : one ? say(one.name) : stage.title + ' drill', back: one ? 'case-' + one.id : 'stage-' + stage.n };
}
function crossScr(lv) { for (;;) { const s = scramble(lv === 'easy' ? 3 : lv === 'medium' ? 5 : 14), d = CrossSolver.length(apply(solved(), s)); if (lv === 'easy' ? d >= 2 && d <= 3 : lv === 'medium' ? d >= 4 && d <= 5 : d >= 4) return s; } }
function crossDrill(lv, test) {
  let scr, st, t0 = 0, raf = 0, plan = 0; onLeave(() => cancelAnimationFrame(raf));
  const next = () => { for (const f of bin.splice(1)) f(); scr = crossScr(lv); st = 'wait'; app.scrollTop = 0;
    app.innerHTML = `<div class="pad">${test ? testHead(test) : ''}${holdHint()}<p class="setup" id="su">${esc(scr)}</p><p class="mut sm">${START.cross}</p><button class="tp" id="tp"><b class="num" id="tt">15</b><span id="tn">Tap to start planning. You have 15 seconds.</span></button><div id="res"></div>${test ? '' : '<button class="wide" id="skip" style="margin-top:12px">Different one</button>'}</div>`;
    if ($('#skip')) $('#skip').onclick = next; $('#tp').onpointerdown = e => { e.preventDefault(); tap(); }; $('#tp').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } }; };
  const tap = () => { hush(); const now = performance.now(); if (st === 'wait') { st = 'plan'; t0 = now; $('#tn').textContent = 'Find all four edges. Tap when you start turning.'; const f = () => { const l = 15 - (performance.now() - t0) / 1000; $('#tt').textContent = l > 0 ? Math.ceil(l) : 'Go'; if (l <= 0) $('#tn').textContent = 'Time is up. Start turning, and tap as you do.'; raf = requestAnimationFrame(f); }; f(); }
    else if (st === 'plan') { if (now - t0 < 300) return; plan = now - t0; st = 'run'; t0 = now; cancelAnimationFrame(raf); $('#tp').classList.add('run'); $('#tn').textContent = 'Count your moves. Tap when the cross is done.'; const f = () => { $('#tt').textContent = ft(performance.now() - t0); raf = requestAnimationFrame(f); }; f(); }
    else if (st === 'run') { if (now - t0 < 250) return; cancelAnimationFrame(raf); st = 'over'; const ms = now - t0; $('#tt').textContent = ft(ms); $('#tp').classList.remove('run'); $('#tn').textContent = plan > 16000 ? 'Planning went over 15 seconds' : 'Stopped'; $('#res').innerHTML = `<h2>How many moves did you use?</h2><p class="mut sm">A half turn counts as one move.</p><div class="opt two" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}" aria-label="${n === 9 ? '9 or more' : n} moves">${n === 9 ? '9+' : n === 2 ? '≤2' : n}</button>`).join('')}</div><button class="wide bad" data-n="99" style="margin-top:10px">The cross was not right</button>`; $('#res').scrollIntoView({ block: 'end' }); $$('[data-n]').forEach(b => b.onclick = () => done(+b.dataset.n, ms)); } };
  const done = (n, ms) => { const s0 = apply(solved(), scr), best = CrossSolver.length(s0), sol = CrossSolver.solve(s0), ok = n <= 8 && plan <= 16000; if (test) testResult(test, ok); S.crossLog = [...(S.crossLog || []), n].slice(-30); save(); if (test) $('#th').outerHTML = testHead(test); $('#tp').style.display = 'none';
    $('#res').innerHTML = `<h2>${n === 99 ? 'Not this time.' : n > 8 ? 'A few moves too many.' : plan > 16000 ? 'Good moves, but the planning ran long.' : n <= best + 1 ? 'Excellent.' : 'That is within 8.'}</h2>${test ? passBanner(test) : ''}<button class="go wide" id="nx">Next cross</button><p style="margin-top:14px">The shortest answer here is <b>${best} move${best > 1 ? 's' : ''}</b>${n < 99 && n > best ? `. You used ${n === 9 ? '9 or more' : n}.` : '.'} Watch one way to do it:</p><div id="rp" style="margin:0 -16px"></div>`; $('#nx').onclick = next; player($('#rp'), { alg: sol, setup: scr, k: 'cross' }); $('#res').scrollIntoView({ block: 'start' }); };
  next(); return { title: test ? 'Cross test' : lv === 'full' ? 'Cross drill' : cap(lv) + ' crosses', back: 'stage-1' };
}
VIEW.plan = () => {
  let scr, mv = [], V;
  const next = () => { for (const f of bin) f(); bin = []; scr = crossScr('full'); mv = []; const s0 = apply(solved(), scr);
    app.innerHTML = `<div class="mat q"><canvas role="img" aria-label="Scrambled cube. Drag to look around."></canvas><div class="views"><button data-w="b">Back</button><button data-w="u">Under</button><button data-w="r">Front</button></div></div><div class="pad"><p class="mut sm">Drag the cube to find the four ringed edges. Type your whole plan. Nothing moves until you tap Check.</p><p class="setup" id="pm" aria-live="polite" style="min-height:42px"></p><div class="key">${['', "'", '2'].map(q => [...'RLFUDB'].map(f => `<button data-m="${f + q}">${f + q}</button>`).join('')).join('')}</div><div class="row" style="flex-wrap:nowrap"><button id="un">Undo</button><button id="cl">Clear</button><button class="go" id="ck">Check</button></div><div id="res"></div><button class="wide" id="nw" style="margin-top:12px">New cube</button></div>`;
    V = new CubeView($('canvas', app), { state: s0, scheme: SC, shift: -.055, yaw: -34, pitch: 24, look: lookFor('cross', { st0: s0 }) }); onLeave(() => V.destroy()); paint();
    $$('[data-w]').forEach(b => b.onclick = () => V.view(...({ b: [146, 24], u: [-34, -40], r: [-34, 24] })[b.dataset.w])); $$('[data-m]').forEach(b => b.onclick = () => { if (mv.length < 16) { mv = simp([...mv, ...parse(b.dataset.m)]); paint(); } }); $('#un').onclick = () => { mv.pop(); paint(); }; $('#cl').onclick = () => { mv = []; paint(); }; $('#nw').onclick = next; $('#ck').onclick = check; };
  const paint = () => { $('#pm').textContent = mv.length ? fmt(mv) + '  (' + mv.length + ')' : 'Your plan shows here'; $('#pm').classList.toggle('mut', !mv.length); for (const q of ['un', 'cl', 'ck']) $('#' + q).disabled = !mv.length; };
  const check = () => { const e = apply(apply(solved(), scr), mv), n = CROSS.filter(h => pieceSolved(e, h)).length, best = CrossSolver.length(apply(solved(), scr)); $('#res').innerHTML = `<h2>${n === 4 ? `It works, in ${mv.length} move${mv.length > 1 ? 's' : ''}.` : `${n} of 4 edges end up right.`}</h2><p>${n === 4 ? mv.length === best ? 'That is the shortest possible.' : `The shortest is ${best}.` : 'Watch your plan and find where it goes off, or see a shortest answer.'}</p><div id="rp" style="margin:0 -16px"></div><button class="wide" id="sb" style="margin-top:12px">Show a shortest answer</button>`; let pl = player($('#rp'), { alg: fmt(mv), setup: scr, k: 'cross' }); $('#sb').onclick = () => { pl.stop(); pl.V.destroy(); const h = $('#rp').cloneNode(false); $('#rp').replaceWith(h); pl = player(h, { alg: CrossSolver.solve(apply(solved(), scr)), setup: scr, k: 'cross' }); $('#res h2').textContent = `Shortest: ${best} moves`; $('#res p').textContent = 'One of the shortest answers for this cube.'; }; $('#res').scrollIntoView({ block: 'start' }); };
  next(); return { title: 'Check my plan', back: 'stage-1' };
};
let AC = null; const click = () => { if (!S.sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); const o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.18, AC.currentTime); g.gain.exponentialRampToValueAtTime(.001, AC.currentTime + .06); o.connect(g).connect(AC.destination); o.start(); o.stop(AC.currentTime + .07); } catch (e) {} };
function slowDrill(test, two) {
  let st = 'wait', pa = 0, ro = 0, t0 = 0, iv = 0, scr; onLeave(() => clearInterval(iv));
  const next = () => { clearInterval(iv); scr = pick(two ? TWOPAIR : XCROSS); st = 'wait'; pa = ro = 0; app.scrollTop = 0; app.innerHTML = `<div class="pad">${test ? testHead(test) : ''}${holdHint()}<p class="setup" id="su">${esc(scr)}</p><p class="mut sm">Start from a solved cube. ${two ? 'The cross and both back pairs stay solved; two front pairs are left. Look at both pairs, then solve them without stopping between.' : 'The cross stays solved, so you go straight into the four pairs.'}</p>
      <div class="fld"><span>Beat: <b id="bv" class="num">${S.beat}</b> turns a minute</span><span class="row" style="flex-wrap:nowrap"><button id="bm" aria-label="Slower">−</button><button id="bp" aria-label="Faster">+</button></span></div><label class="fld">Click sound<input type="checkbox" id="snd" ${S.sound ? 'checked' : ''}></label>
      <button class="tp" id="tp" style="margin-top:14px"><b id="tt">Start</b><span id="tn">One turn per beat. Never stop. Tap to begin.</span></button><div class="row" id="cnt" style="margin-top:12px;flex-wrap:nowrap"><button id="pb">I paused: 0</button><button id="rb">I rotated: 0</button></div><div id="res"></div>${test ? '' : '<button class="wide" id="skip" style="margin-top:12px">Different one</button>'}</div>`;
    const sb = d => { S.beat = Math.max(20, Math.min(160, S.beat + d)); $('#bv').textContent = S.beat; save(); if (st === 'run') beat(); }; $('#bm').onclick = () => sb(-10); $('#bp').onclick = () => sb(10); $('#snd').onchange = e => { S.sound = e.target.checked; save(); click(); }; $('#pb').onclick = () => { pa++; $('#pb').textContent = 'I paused: ' + pa; }; $('#rb').onclick = () => { ro++; $('#rb').textContent = 'I rotated: ' + ro; }; if ($('#skip')) $('#skip').onclick = next; $('#tp').onpointerdown = e => { e.preventDefault(); tap(); }; $('#tp').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } }; };
  let on = false; const beat = () => { clearInterval(iv); iv = setInterval(() => { on = !on; const e = $('#tp'); if (!e) return; e.style.outline = on ? '8px solid var(--pop)' : 'none'; click(); }, 60000 / S.beat); };
  const tap = () => { hush(); if (st === 'wait') { st = 'run'; t0 = performance.now(); $('#tp').classList.add('run'); $('#tt').textContent = 'Turn'; $('#tn').textContent = two ? 'Tap when both pairs are in' : 'Tap when all four pairs are in'; click(); beat(); } else if (st === 'run' && performance.now() - t0 > 600) { st = 'over'; clearInterval(iv); const s = (performance.now() - t0) / 1000; $('#tp').style.display = 'none'; $('#res').innerHTML = `<h2>${s.toFixed(0)} seconds</h2><p>Fix the counts above if you missed any, then save.</p><button class="go wide" id="sv">Save it</button>${test ? '<button class="wide bad" id="bd" style="margin-top:10px">I got stuck or broke a pair</button>' : ''}`; $('#sv').onclick = () => done(true); if ($('#bd')) $('#bd').onclick = () => done(false); $('#res').scrollIntoView({ block: 'end' }); } };
  const done = ok => { const hit = ok && pa <= 2 && ro <= 1; if (test) { testResult(test, hit); $('#th').outerHTML = testHead(test); } $('#cnt').style.display = 'none'; $('#res').innerHTML = `<h2>${!ok ? 'It does not count.' : hit ? pa === 0 ? 'No pauses at all.' : 'Smooth enough.' : 'Slow the beat down.'}</h2><p>${ok ? `${pa} pause${pa === 1 ? '' : 's'}, ${ro} rotation${ro === 1 ? '' : 's'}. ` : ''}${hit ? pa === 0 ? 'Raise the beat by 10 if the next one goes the same way.' : 'Keep this beat until the pauses go away.' : 'Drop the beat by 10 and look for the next pair earlier.'}</p>${test ? passBanner(test) : ''}<button class="go wide" id="nx">Next one</button>`; $('#nx').onclick = next; save(); };
  next(); return { title: test ? 'No-pause test' : two ? 'Two pairs' : 'Slow F2L', back: 'stage-5' };
}

/* ---------- quiz ---------- */
const solvesCase = (c, st, alg) => { for (let i = 0; i < (c.kind === 'cross' ? 1 : 4); i++) { const s = clone(st); if (i) apply(s, [['U', i]]); apply(s, alg); if (c.kind === 'cross' ? crossOK(s) : c.kind === 'f2l' ? f2lOK(s) : c.sk === 'eo' ? f2lOK(s) && topOriented(s, 2) : c.kind === 'oll' ? f2lOK(s) && topOriented(s) : c.sk === 'pc' ? f2lOK(s) && topOriented(s) && llSolved(s, 3) : f2lOK(s) && llSolved(s)) return true; } return false; };
function question(host, c, cb, n = 4) {
  const base = caseState(c), st = clone(base); if (isLL(c)) { const r = rnd(4); if (r) apply(st, [['U', r]]); }
  const flat = a => fmt(parse(a)), seen = new Set([flat(c.alg)]), opts = [c]; const near = CASES.filter(q => q.sk === c.sk && q.id !== c.id);
  for (const q of [...shuffle(near.filter(q => q.group === c.group)), ...shuffle(near.filter(q => q.group !== c.group))]) { if (opts.length >= n) break; const a = flat(q.alg); if (seen.has(a) || solvesCase(c, base, q.alg)) continue; seen.add(a); opts.push(q); }
  host.innerHTML = `<div class="mat q">${isLL(c) ? diag(st, c.kind, c.only, false) : '<canvas role="img" aria-label="Cube with the case. Drag to turn it."></canvas>'}</div><div class="pad"><h2 style="margin-top:4px">${isLL(c) ? 'Which algorithm solves this? (Turn the top first if needed.)' : c.kind === 'cross' ? 'Which moves finish the cross?' : 'Which moves put the ringed pair in?'}</h2><div class="opt">${shuffle(opts).map(o => `<button data-o="${o.id}">${esc(o.alg)}</button>`).join('')}</div><div id="qa"></div></div>`;
  if (!isLL(c)) { const [y, p] = viewFor(c.kind, c.slot), V = new CubeView($('canvas', host), { state: st, scheme: SC, yaw: y, pitch: p, look: lookFor(c.kind, { st0: base, slot: c.slot }) }); onLeave(() => V.destroy()); }
  $$('[data-o]', host).forEach(b => b.onclick = () => { const ok = b.dataset.o === c.id; $$('[data-o]', host).forEach(q => { q.disabled = true; if (q.dataset.o === c.id) { q.classList.add('good'); q.style.opacity = 1; } }); if (!ok) { b.classList.add('bad'); b.style.opacity = 1; } cb(ok, $('#qa', host)); });
}
VIEW.quiz = a => {
  if (a === '5') return trackQuiz(); const s = stageOf(a); let pool = a === 'mix' ? CASES.filter(c => LIVE.some(l => l.sets.includes(c.sk)) && status(c)) : s ? learning(s.sets) : []; if (!pool.length) return VIEW.path();
  const N = 10; let i = 0, right = 0, last = null, queue = [];
  const next = () => { for (const f of bin) f(); bin = []; app.scrollTop = 0; if (i >= N) return end(); i++; const due = queue.findIndex(q => q.at <= i); const c = due >= 0 ? queue.splice(due, 1)[0].c : choose(pool, last); last = c.id;
    question(app, c, (ok, box) => { mark(c, ok); if (ok) right++; else queue.push({ c, at: i + 3 }); box.innerHTML = `<h2>${ok ? 'Right.' : 'Not that one.'} ${esc(say(c.name))}</h2>${c.why ? `<p>${esc(say(c.why))}</p>` : c.kind === 'pll' ? `<p>${esc(pllClues(c))}</p>` : ''}<button class="go wide" id="nx">${i >= N ? 'See how you did' : 'Next question'}</button><div id="rp" style="margin:16px -16px 0"></div>`; $('#nx').onclick = next; caseView($('#rp'), c); $('#nx').scrollIntoView({ block: 'end' }); }); $('#title').textContent = `Question ${i} of ${N}`; };
  const end = () => { $('#title').textContent = 'Quiz'; const w = [...pool].filter(c => S.cs[c.stat] && S.cs[c.stat].b < 3).sort((x, y) => weight(y) - weight(x)).slice(0, 6); app.innerHTML = `<div class="pad"><h1>${right} of ${N} right</h1><p>${right >= 9 ? 'Strong. Add a new case next.' : right >= 6 ? 'Getting there. The ones you missed will come back sooner.' : 'Go back over the cases below, then try again.'}</p><div class="stack"><button class="go" id="ag">Another 10</button>${sess ? '<button id="fs">Done with this step</button>' : `<button data-go="${s ? 'stage-' + s.n : 'today'}">Finish</button>`}</div>${w.length ? `<h2>Look at these again</h2>${grid(w)}` : ''}</div>`; paintThumbs(app); $('#ag').onclick = () => { i = right = 0; queue = []; next(); }; if ($('#fs')) $('#fs').onclick = () => finishStep(true); };
  next(); return { title: 'Quiz', back: s ? 'stage-' + s.n : 'today' };
};
const TOPC = [[1, 1, 1], [-1, 1, 1], [-1, 1, -1], [1, 1, -1]], TOPN = ['Front right', 'Front left', 'Back left', 'Back right'];
function trackQuiz() {
  const N = 10, pool = inSets(['basic']).map(c => ({ ...c, stat: 'track-' + c.id, id: 'track-' + c.id })); let i = 0, right = 0, last = null, queue = [];
  const next = () => { for (const f of bin) f(); bin = []; app.scrollTop = 0; if (i >= N) { $('#title').textContent = 'Track quiz'; app.innerHTML = `<div class="pad"><h1>${right} of ${N} right</h1><p>${right >= 8 ? 'You can see through the insert. Use it in slow solves now.' : 'Follow one corner with your eyes during each insert on your real cube.'}</p><div class="stack"><button class="go" id="ag">Another 10</button>${sess ? '<button id="fs">Done with this step</button>' : '<button data-go="stage-5">Finish</button>'}</div></div>`; $('#ag').onclick = () => { i = right = 0; next(); }; if ($('#fs')) $('#fs').onclick = () => finishStep(true); return; }
    i++; const due = queue.findIndex(q => q.at <= i), c = due >= 0 ? queue.splice(due, 1)[0].c : choose(pool, last); last = c.id;
    const st0 = apply(solved(), invert(c.alg)), end = apply(clone(st0), c.alg), used = SLOTS[c.slot][0]; const cand = st0.filter(s => s.c === 'U' && kind(s.h) === 3 && s.p[1] === 1 && !eq(s.h, used)).map(s => s.h), ring = pick(cand), to = TOPC.findIndex(p => eq(p, end.find(s => eq(s.h, ring)).p));
    $('#title').textContent = `Track ${i} of ${N}`; const look = s => eq(s.h, ring) ? 3 : eqAny(SLOTS[c.slot], s.h) ? 2 : s.h[1] === 1 ? 1 : 0;
    app.innerHTML = `<div class="mat q"><canvas role="img" aria-label="Cube with one top corner ringed"></canvas></div><div class="pad"><h2 style="margin-top:4px">After this insert, where is the ringed corner?</h2><p class="setup">${esc(c.alg)}</p><div class="opt two">${[2, 3, 1, 0].map(k => `<button data-k="${k}">${TOPN[k]}</button>`).join('')}</div><div id="qa"></div></div>`; const V = new CubeView($('canvas', app), { state: clone(st0), scheme: SC, yaw: -20, pitch: 46, look }); let dead = false; onLeave(() => { dead = true; V.destroy(); });
    $$('[data-k]').forEach(b => b.onclick = async () => { const ok = +b.dataset.k === to; $$('[data-k]').forEach(q => { q.disabled = true; if (+q.dataset.k === to) { q.classList.add('good'); q.style.opacity = 1; } }); if (!ok) { b.classList.add('bad'); b.style.opacity = 1; queue.push({ c, at: i + 3 }); } else right++; mark(c, ok); $('#qa').innerHTML = `<h2>${ok ? 'Right.' : 'It ends at the ' + TOPN[to].toLowerCase() + '.'}</h2><button class="go wide" id="nx">Next question</button>`; $('#nx').onclick = next; app.scrollTo({ top: 0 }); for (const m of parse(c.alg)) { if (dead) return; await V.move(m, 520); await sleep(120); } }); };
  next(); return { title: 'Track quiz', back: 'stage-5' };
}

/* ---------- timed solves with splits ---------- */
VIEW.solve = () => {
  let st = 'idle', scr = scramble(20), t0 = 0, tI = 0, raf = 0, sp = [], pen = 0, last = null, prevT = 0; const n0 = sess ? today().n0 : S.solves.length; onLeave(() => cancelAnimationFrame(raf));
  const PH = [['cross', 'Tap when the cross is done', '--c1'], ['f2l', 'Tap when F2L is done', '--c2'], ['ll', 'Tap when it is solved', '--c3']];
  const idle = () => { cancelAnimationFrame(raf); document.body.classList.remove('full'); st = 'idle'; app.className = ''; const done = S.solves.filter(s => s.at >= dayStart() && s.sp).length, s = last && S.solves.find(x => x.id === last);
    app.innerHTML = `<div class="pad">${s ? `<div class="big num">${fsv(s)}</div><div class="kv">${['cross', 'f2l', 'll'].map((k, i) => `<div><b class="num">${ft(s.sp[i])}</b><span>${PN[k]}</span></div>`).join('')}</div><div class="row" style="margin-bottom:22px">${[['OK', 0], ['+2', 2000], ['DNF', -1]].map(([l, p]) => `<button data-p="${p}" class="${s.pen === p ? 'go' : ''}" style="flex-basis:60px">${l}</button>`).join('')}<button id="dl" style="flex-basis:80px">Delete</button></div>` : ''}${holdHint()}<p class="setup" id="su">${esc(scr)}</p><p class="mut sm">Start from a solved cube. You tap four times: start, cross done, F2L done, solved.</p><button class="tp" id="tp"><b style="font-size:40px">${S.insp ? 'Inspect' : 'Start'}</b><span>${done >= 5 ? done + ' solves with splits today' : `Solve ${done + 1} of 5 today`}</span></button><label class="fld">15-second inspection<input type="checkbox" id="ins" ${S.insp ? 'checked' : ''}></label><div class="row" style="margin-top:14px"><button id="nw">New scramble</button><button data-go="times">See my splits</button></div><p class="sm" style="margin-top:18px">For plain timing with no splits, use <a href="${TIMER_URL}" target="_blank" rel="noopener">Cube Timer</a>.</p></div>`;
    $('#tp').onclick = () => S.insp ? inspect() : run(); $('#nw').onclick = () => { scr = scramble(20); idle(); }; $('#ins').onchange = e => { S.insp = e.target.checked; save(); idle(); }; $$('[data-p]').forEach(b => b.onclick = () => { s.pen = +b.dataset.p; s.sy = 0; save(); flush(); idle(); }); if ($('#dl')) $('#dl').onclick = () => { drop(last); last = null; idle(); }; };
  const zone = (big, nx, col) => { document.body.classList.add('full'); app.innerHTML = `<div class="zone" id="zn" tabindex="0" style="background:${col}"><div class="big num" id="zt">${big}</div><div class="nx" id="zx">${nx}</div><button id="zc">Cancel</button></div>`; $('#zc').onpointerdown = e => e.stopPropagation(); $('#zc').onclick = idle; $('#zn').onpointerdown = e => { e.preventDefault(); tap(); }; };
  const inspect = () => { st = 'insp'; tI = prevT = performance.now(); zone('15', 'Plan the cross. Tap to start.', '#5a2450'); wake(); const f = () => { const l = 15 - (performance.now() - tI) / 1000; if (l <= -2) { idle(); $('#tp span').textContent = 'Inspection ran past 17 seconds, so it reset.'; return; } $('#zt').textContent = l > 0 ? Math.ceil(l) : '+2'; raf = requestAnimationFrame(f); }; f(); };
  const FILL = ['#1f5fe0', '#c4005f', '#8a5a00'];
  const run = () => { pen = st === 'insp' && performance.now() - tI > 15000 ? 2000 : 0; cancelAnimationFrame(raf); st = 'run'; sp = []; t0 = prevT = performance.now(); zone('0.0', PH[0][1], FILL[0]); wake(); const f = () => { $('#zt').textContent = ft(performance.now() - t0, 1); raf = requestAnimationFrame(f); }; f(); };
  const tap = () => { hush(); const now = performance.now(); if (now - prevT < 350) return; if (st === 'insp') return run(); if (st !== 'run') return; sp.push(Math.round(now - prevT)); prevT = now; if (sp.length === 3) { cancelAnimationFrame(raf); const s = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t: sp[0] + sp[1] + sp[2], pen, at: Date.now(), scr, sp }; S.solves.push(s); last = s.id; const s5 = stageOf(5); if (s5) checkPass(s5); save(); flush(); scr = scramble(20); idle(); return; } $('#zn').style.background = FILL[sp.length]; $('#zx').textContent = PH[sp.length][1]; };
  const key = e => { if (e.code === 'Space' && (st === 'run' || st === 'insp')) { e.preventDefault(); if (!e.repeat) tap(); } }; document.addEventListener('keydown', key); onLeave(() => document.removeEventListener('keydown', key));
  idle(); return { title: 'Timed solve', back: 'times' };
};
const dayStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const drop = id => { S.solves = S.solves.filter(x => x.id !== id); S.del.push(id); save(); flush(); };
let lock = null; async function wake() { try { if (!lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } } catch (e) {} }

/* ---------- times ---------- */
VIEW.times = () => {
  const L = S.solves, p = pace(), t = targets(), g = nextGoal(), w = slowest(), max = Math.max(p.cross, p.f2l, p.ll, t.f2l) * 1.08, C = { cross: '--c1', f2l: '--c2', ll: '--c3' }, best = L.length ? Math.min(...L.map(eff)) : null, a5 = ao(L, 5);
  const st = w.k === 'cross' ? 1 : w.k === 'f2l' ? [2, 3, 5].find(n => stageOf(n) && !passed(n)) || (stageOf(5) ? 5 : 2) : [4, 6, 7].find(n => stageOf(n) && !passed(n)) || 0, c = current(), okNow = st && (st <= c.n || passed(st));
  const adv = w.k === 'cross' ? 'Plan the whole cross in inspection, so your hands never stop at the start.' : w.k === 'f2l' ? 'Most F2L time is searching, not turning. Learn quick inserts first, then practice slow solves with no pauses.' : 'Faster recognition is the gain here. Drill the cases you are still learning.';
  app.innerHTML = `<div class="pad"><h1>${w.over > 0 ? `${PN[w.k]} is slowing you down most` : 'You are on pace for ' + g}</h1><p>${w.over > 0 ? `It takes about ${w.v.toFixed(1)} s. For a ${g}-second average, aim for ${w.t.toFixed(1)} s. ${adv}` : 'All three parts are at or under target. Keep doing timed solves to prove it.'}</p>
    <div class="sp">${['cross', 'f2l', 'll'].map(k => `<div><div class="t"><b>${PN[k]}</b><span class="num">${p[k].toFixed(1)} s <span class="mut">target ${t[k].toFixed(1)}</span></span></div><div class="g"><i style="width:${p[k] / max * 100}%;background:var(${C[k]})"></i><u style="left:${t[k] / max * 100}%"></u></div></div>`).join('')}</div>
    <p class="mut sm">${p.real ? `Average of your last ${p.real} solves with splits.` : `Based on your starting numbers (${S.base.solve} s solve, ${S.base.f2l} s F2L). The cross and last layer are a rough guess until you do 5 solves with splits.`} The dashed line is the target for ${g} seconds.</p>
    <div class="stack"><button class="go" data-go="solve">Do a timed solve</button>${st ? `<button data-go="stage-${okNow ? st : c.n}">Practice next: ${stageOf(okNow ? st : c.n).title}</button>` : ''}</div>${st && !okNow ? `<p class="mut sm" style="margin-top:10px">Your current stage comes first, because the next one builds on it.</p>` : ''}
    <div class="kv" style="margin-top:26px"><div><b class="num">${ft(best)}</b><span>Best</span></div><div><b class="num">${ft(a5)}</b><span>Average of 5</span></div><div><b class="num">${ft(ao(L, 12))}</b><span>Average of 12</span></div></div>
    ${split().length >= 2 ? `<h2>Last solves by part</h2><div class="lg">${['cross', 'f2l', 'll'].map(k => `<span><i style="background:var(${C[k]})"></i>${PN[k]}</span>`).join('')}</div><svg id="chart" role="img" aria-label="Stacked bars of recent solves by part"></svg><p class="mut sm num" id="ct" style="min-height:24px">Tap a bar for its splits.</p>` : ''}
    <h2>Solves</h2><p class="sm">Plain timing lives in <a href="${TIMER_URL}" target="_blank" rel="noopener">Cube Timer</a>. You can <a href="#options" data-go="options">bring those times in here</a>.</p>${L.length ? [...L].reverse().slice(0, 60).map(s => `<div class="sv"><b class="num">${esc(fsv(s))}</b><span class="num">${s.sp ? s.sp.map(v => ft(v, 1)).join(' / ') : 'From Cube Timer'}${s.imp ? '' : ' · ' + new Date(s.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span><button data-del="${esc(s.id)}" aria-label="Delete this solve">${IC.x}</button></div>`).join('') : '<p class="mut">No solves here yet. The first five show where your time goes.</p>'}</div>`;
  $$('[data-del]').forEach(b => b.onclick = () => { if (b.dataset.sure) { drop(b.dataset.del); const y = app.scrollTop; show(); app.scrollTop = y; } else { b.dataset.sure = 1; b.textContent = 'Sure?'; b.style.color = 'var(--no)'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.innerHTML = IC.x; b.style.color = ''; } }, 3000); } });
  const svg = $('#chart'); if (svg) { const D = split().slice(-15), draw = () => { const W = svg.clientWidth || 340, H = 200, x0 = 34, gl = g * 1000, mx = Math.max(gl, ...D.map(s => s.t)) * 1.06, Y = v => 8 + (H - 16) * (1 - v / mx), bw = Math.min(24, (W - x0) / D.length - 5), stp = (W - x0) / D.length; let h = ''; const tick = mx > 45000 ? 20000 : 10000; for (let v = 0; v < mx; v += tick) h += `<line x1="${x0}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${x0 - 6}" y="${Y(v) + 5}" text-anchor="end" font-size="13" fill="var(--mut)">${v / 1000}</text>`;
      D.forEach((s, i) => { let y = 0; const x = x0 + stp * i + (stp - bw) / 2; s.sp.forEach((v, j) => { const a = Y(y + v), b = Y(y) - (j ? 2 : 0); h += `<rect x="${x}" y="${a}" width="${bw}" height="${Math.max(1, b - a)}" ${j === 2 ? 'rx="3"' : ''} fill="var(--c${j + 1})"/>`; y += v; }); h += `<rect data-b="${i}" x="${x0 + stp * i}" y="0" width="${stp}" height="${H}" fill="transparent" style="cursor:pointer"/>`; }); h += `<line x1="${x0}" x2="${W}" y1="${Y(gl)}" y2="${Y(gl)}" stroke="var(--mut)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${W}" y="${Y(gl) - 5}" text-anchor="end" font-size="13" fill="var(--ink)" stroke="var(--bg)" stroke-width="4" paint-order="stroke">goal ${g} s</text>`; svg.innerHTML = h; };
    const ro = new ResizeObserver(draw); ro.observe(svg); onLeave(() => ro.disconnect()); const tip = e => { const b = e.target.closest('[data-b]'); if (b) { const s = D[+b.dataset.b]; $('#ct').textContent = `${fsv(s)}: cross ${ft(s.sp[0], 1)}, F2L ${ft(s.sp[1], 1)}, last layer ${ft(s.sp[2], 1)}`; } }; svg.onclick = tip; svg.onpointermove = tip; }
  return { title: 'Times' };
};

/* ---------- notation ---------- */
VIEW.moves = () => {
  app.innerHTML = `<div class="stick"><div class="mat q"><canvas role="img" aria-label="Cube that shows the move you tap. Drag to turn it."></canvas><div class="cap" id="mc" aria-live="polite">Tap a move to see it</div></div></div><div class="pad"><h1>Move notation</h1>${NOTATION.map(([t, x, m]) => `<h2>${t}</h2><p>${x}</p><div class="nt">${m.map(q => `<button data-n="${q}">${q}</button>`).join('')}</div>`).join('')}<h2>Reading an algorithm</h2><p>Do the moves from left to right. Brackets only group moves that flow together in your hands. They do not change what you do.</p><button class="wide" id="rs">Reset the cube</button></div>`;
  const V = new CubeView($('canvas', app), { state: solved(), scheme: SC, yaw: -34, pitch: 27, look: () => 2 }); onLeave(() => V.destroy());
  $$('[data-n]').forEach(b => b.onclick = () => { $$('.nt .on').forEach(q => q.classList.remove('on')); b.classList.add('on'); const [k, n] = parse(b.dataset.n)[0]; $('#mc').textContent = `${b.dataset.n}: ${MOVEWORDS[k]}, ${n === 2 ? 'half turn' : 'xyz'.includes(k) ? 'quarter turn' : k === 'M' ? (n === 1 ? 'front goes down' : 'front goes up') : n === 1 ? 'clockwise' : 'counterclockwise'}`; V.move([k, n], 750); }); $('#rs').onclick = () => { V.set(solved()); $('#mc').textContent = 'Tap a move to see it'; };
  return { title: 'Moves', back: S.placed ? null : 'start' };
};

/* ---------- options, backup, import ---------- */
const COLS = ['W', 'Y', 'G', 'B', 'R', 'O'];
const swatches = () => `<div class="sw" role="group" aria-label="Cross color">${COLS.map(c => `<button data-cc="${c}" aria-label="${COLNAME[c]}" aria-pressed="${S.cross === c}" style="background:${REAL[c]}"></button>`).join('')}</div>`;
const bindSw = re => $$('[data-cc]').forEach(b => b.onclick = () => { S.cross = b.dataset.cc; SC = schemeFor(S.cross); save(); re(); });
const encode = () => 'CC1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ ...progress(), solves: S.solves.map(s => { const o = cleanSolve(s); delete o.scr; return o; }) }))));
function decode(t) { const m = t.replace(/\s+/g, '').match(/^CC1\.([A-Za-z0-9+/=]+)$/); if (!m) throw 0; const j = JSON.parse(decodeURIComponent(escape(atob(m[1])))); if (!j || j.v !== 1 || !Array.isArray(j.solves) || typeof j.cs !== 'object') throw 0; j.solves = j.solves.filter(okSolve).map(normSolve); return j; }
function readTimes(txt) { const out = []; for (const l of txt.split(/\n/)) { const m = l.match(/^\s*(?:\d+\.\s+)?(DNF|(?:\d+:)?\d+\.\d+)(\+?)(?:\s+(.*))?$/); if (!m) continue; const [a, b] = m[1].split(':'); const t = m[1] === 'DNF' ? 0 : Math.round((b ? +a * 60 + +b : +a) * 1000); out.push({ t, pen: m[1] === 'DNF' ? -1 : 0, scr: (m[3] || '').trim() }); } return out; }
function addTimes(list) { const has = new Set(S.solves.filter(s => s.imp).map(s => s.t + '|' + s.scr)); let n = 0, base = S.solves.filter(s => s.imp).length; for (const x of list) { if (has.has(x.t + '|' + x.scr)) continue; has.add(x.t + '|' + x.scr); n++; S.solves.push({ id: 'ct' + Date.now().toString(36) + (base + n).toString(36), t: x.t, pen: x.pen, scr: x.scr, at: base + n, imp: 1 }); } S.solves.sort((a, b) => a.at - b.at); if (n) { const ok = S.solves.filter(s => s.imp && s.pen !== -1).slice(-12); if (ok.length >= 5) S.base.solve = Math.round(mean(ok.map(eff)) / 1000); } save(); flush(); return n; }
const importBox = () => `<p class="sm">Cube Timer keeps its times where this page cannot read them on its own. In Cube Timer, tap the gear, then <b>Copy all times</b>. Paste here. Cube Timer is not changed.</p><textarea id="itx" placeholder="1. 38.42   R U R' ..." aria-label="Times copied from Cube Timer" autocapitalize="off" autocorrect="off" spellcheck="false">${esc(S.draft || '')}</textarea><button class="wide" id="ibt" style="margin-top:8px">Add these times</button><p class="sm" id="ims" aria-live="polite"></p>`;
const bindImport = cb => { $('#itx').oninput = e => { S.draft = e.target.value.slice(0, 20000); local(); }; $('#ibt').onclick = () => { const l = readTimes($('#itx').value); if (!l.length) { $('#ims').textContent = 'No times found in that text. Each line should start with a time, such as 38.42.'; return; } const n = addTimes(l); $('#itx').value = ''; delete S.draft; local(); $('#ims').textContent = n ? `Added ${n} time${n > 1 ? 's' : ''}.` : 'Those times are already here.'; if (cb) cb(); }; };
VIEW.options = () => {
  app.innerHTML = `<div class="pad"><h1>Settings</h1><h2>Cross color</h2><p class="mut sm">The cross goes on the bottom. Every cube, setup and hint switches to match.</p>${swatches()}<div style="margin-top:12px">${holdHint()}</div>
    <label class="fld">15-second inspection in timed solves<input type="checkbox" id="oi" ${S.insp ? 'checked' : ''}></label><label class="fld">Videos start by themselves<input type="checkbox" id="oa" ${S.auto ? 'checked' : ''}></label><label class="fld">Click sound in slow solves<input type="checkbox" id="os" ${S.sound ? 'checked' : ''}></label>
    <h2>Home Screen</h2><button class="wide" data-go="home">How to add this app</button>
    <h2>Bring in Cube Timer times</h2>${importBox()}
    <h2>Backup code</h2><p class="mut sm"><span id="sync">${esc(syncMsg)}</span>. A backup code is a second copy you can keep in Notes.</p><button class="go wide" id="bc">Copy backup code</button><textarea id="bt" readonly aria-label="Your backup code" style="margin-top:10px;display:none"></textarea>
    <h3>Restore from a code</h3><textarea id="rt" placeholder="CC1...." aria-label="Paste a backup code" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><button class="wide" id="rb2" style="margin-top:8px">Restore</button><p class="sm" id="rm" aria-live="polite"></p>
    <h2>Start over</h2><div class="stack"><button id="rp2">Redo the placement check</button><button id="wipe" class="bad">Erase all progress</button></div><p class="sm" style="margin-top:22px">Time normal solves in <a href="${TIMER_URL}" target="_blank" rel="noopener">Cube Timer</a>.</p></div>`;
  bindSw(() => { const y = app.scrollTop; show(); app.scrollTop = y; }); bindImport(); $('#oa').onchange = e => { S.auto = e.target.checked; save(); }; $('#oi').onchange = e => { S.insp = e.target.checked; save(); }; $('#os').onchange = e => { S.sound = e.target.checked; save(); };
  $('#bc').onclick = e => { const t = encode(); $('#bt').style.display = ''; $('#bt').value = t; copy(t, e.target, 'Copy backup code'); };
  $('#rb2').onclick = e => { let j; try { j = decode($('#rt').value); } catch (x) { $('#rm').textContent = 'That code is not complete. Copy the whole thing, starting with CC1.'; return; } if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to replace what is here'; $('#rm').textContent = `This code has ${j.solves.length} solve${j.solves.length === 1 ? '' : 's'} and ${Object.keys(j.cs).length} started cases.`; return; } const keep = new Set(j.solves.map(s => s.id)), gone = S.solves.filter(s => !keep.has(s.id)).map(s => s.id); S = Object.assign(fresh(), j, { del: gone }); SC = schemeFor(S.cross); save(); flush(); go('today'); show(); };
  $('#rp2').onclick = () => { S.place = { step: 0 }; S.placed = 0; S.redo = 1; save(); go('start'); };
  $('#wipe').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to erase everything'; return; } const gone = [...new Set([...S.del, ...S.solves.map(s => s.id)])]; S = fresh(); S.del = gone; S.redo = 1; SC = schemeFor(S.cross); save(); flush(); go('start'); show(); };
  return { title: 'Settings', back: S.placed ? 'today' : 'start' };
};

/* ---------- placement check ---------- */
VIEW.start = () => {
  const P = S.place = S.place || { step: 0 }, step = n => { P.step = n; save(); show(); }, LLOK = READY >= 4;
  if (P.step === 0) {
    app.innerHTML = `<div class="mat"><canvas role="img" aria-label="Solved cube. Drag to turn it."></canvas></div><div class="pad"><h1>Let's find your starting point</h1><p>A few questions, about three minutes, so you skip what you already know. Have your cube nearby.</p>
      <h2>Your times</h2><p class="mut sm">Filled in from October: solves of 35 to 40 seconds, F2L of 25 to 30. Change them if you are faster now.</p><label class="fld">A good solve, in seconds<input type="number" inputmode="decimal" id="p1" min="8" max="300" value="${S.base.solve}"></label><label class="fld">F2L after the cross<input type="number" inputmode="decimal" id="p2" min="3" max="250" value="${S.base.f2l}"></label>
      <h2>Your cross color</h2>${swatches()}<div style="margin-top:12px">${holdHint()}</div><button class="go wide" id="nx">Next</button><h2>Bring in Cube Timer times (optional)</h2>${importBox()}<p class="mut sm" style="margin-top:16px">Used this before? <a href="#options" data-go="options">Restore a backup code</a>, or wait a moment while your account loads. <span id="sync">${esc(syncMsg)}</span></p></div>`;
    const V = new CubeView($('canvas', app), { state: solved(), scheme: SC, look: () => 2 }); onLeave(() => V.destroy()); const keep = () => { const a = +$('#p1').value, b = +$('#p2').value; if (a >= 8 && a <= 300) S.base.solve = a; if (b >= 3 && b < S.base.solve) S.base.f2l = b; }; $('#p1').onchange = $('#p2').onchange = () => { keep(); local(); }; bindSw(() => { keep(); const y = app.scrollTop; show(); app.scrollTop = y; }); bindImport(() => { $('#p1').value = S.base.solve; }); $('#nx').onclick = () => { keep(); step(1); };
  } else if (P.step === 1) {
    app.innerHTML = `<div class="pad"><h1>The cross</h1><p>With 15 seconds to look first, how often do you finish the cross on the <b>bottom</b> in 8 moves or fewer?</p><div class="opt"><button data-v="2">Most of the time</button><button data-v="1">Sometimes</button><button data-v="0">I build it on top, or I'm not sure</button></div></div>`; $$('[data-v]').forEach(b => b.onclick = () => { P.cross = +b.dataset.v; P.q = shuffle(inSets(['cross']).filter(c => parse(c.alg).length > 1)).slice(0, 2).map(c => c.id); P.r = []; step(P.cross === 2 ? 2 : 3); });
  } else if (P.step === 2) { ask(P.q, () => { P.crossOK = P.r.every(Boolean); step(3); });
  } else if (P.step === 3) {
    app.innerHTML = `<div class="pad"><h1>F2L</h1><p>Can you put a pair into <b>all four</b> slots, including the back ones, without turning the whole cube?</p><div class="opt"><button data-v="1">Yes, usually</button><button data-v="0">Not yet</button></div></div>`; $$('[data-v]').forEach(b => b.onclick = () => { P.f2l = +b.dataset.v; const l = shuffle(inSets(['basic'])); P.q = ['FR', 'FL', 'BR', 'BL'].map(s => l.find(c => c.slot === s).id); P.r = []; step(4); });
  } else if (P.step === 4) { ask(P.q, () => { P.f2lOK = P.f2l && P.r.filter(Boolean).length >= 3; step(LLOK ? 5 : 7); });
  } else if (P.step === 5) {
    const l = inSets(['eo', 'oc', 'pc', 'pe']); P.know = P.know || []; app.innerHTML = `<div class="pad"><h1>Last layer</h1><p>Tap every case you can solve <b>without looking up the moves</b>. Leave the rest.</p>${['eo', 'oc', 'pc', 'pe'].map(k => `<h2>${SETS[k].title}</h2><div class="grid">${CASES.filter(c => c.sk === k).map(c => `<button class="cs" data-c="${c.id}" aria-pressed="${P.know.includes(c.id)}">${thumb(c)}<span>${esc(c.name)}</span></button>`).join('')}</div>`).join('')}<div class="stack" style="margin-top:22px"><button id="all">Select all 16</button><button class="go" id="nx">Next</button></div></div>`; $$('[data-c]').forEach(b => b.onclick = () => { const i = b.dataset.c; P.know = P.know.includes(i) ? P.know.filter(x => x !== i) : [...P.know, i]; b.setAttribute('aria-pressed', P.know.includes(i)); local(); }); $('#all').onclick = () => { P.know = l.map(c => c.id); local(); $$('[data-c]').forEach(b => b.setAttribute('aria-pressed', true)); }; $('#nx').onclick = () => { P.q = shuffle(P.know).slice(0, 5); P.r = []; step(P.q.length ? 6 : 7); };
  } else if (P.step === 6) { ask(P.q, () => step(7), 1);
  } else {
    const wrong = P.wrong || [], know = (P.know || []).filter(i => !wrong.includes(i)), skip = { 1: P.cross === 2 && P.crossOK, 2: !!P.f2lOK, 4: LLOK && (P.know || []).length === 16 && wrong.length <= 1 }; const first = LIVE.find(s => !skip[s.n] && !passed(s.n)) || LIVE[0];
    app.innerHTML = `<div class="pad"><h1>Start at stage ${first.n}: ${first.title}</h1><p>${esc(first.goal)}</p>${LIVE.map(s => `<div class="li ${skip[s.n] ? 'ok' : s === first ? 'cur' : ''}"><span class="n">${skip[s.n] ? '✓' : s.n}</span><div><b>${s.title}</b><small>${skip[s.n] ? 'You can skip this one' : s === first ? 'Start here' : s.n === 1 ? 'Worth checking' : s.n === 4 && know.length ? know.length + ' of 16 marked as known' : ''}</small></div></div>`).join('')}${know.length ? `<p class="mut sm" style="margin-top:14px">${know.length} last-layer case${know.length > 1 ? 's are' : ' is'} marked as known, so practice starts with the others.</p>` : ''}<div class="stack" style="margin-top:20px"><button class="go" id="fin">Start training</button><button id="re">Answer again</button></div></div>`;
    $('#re').onclick = () => { S.place = { step: 0 }; save(); show(); }; $('#fin').onclick = () => { for (const n in skip) if (skip[n] && !S.pass[n]) S.pass[n] = { at: Date.now(), how: 'skip' }; for (const i of know) { const c = BY[i]; if (status(c) < 2) S.cs[c.stat] = { b: 3, n: 1, m: 0, t: [] }; } for (const i of wrong) if (BY[i] && !S.cs[BY[i].stat]) S.cs[BY[i].stat] = { b: 0, n: 1, m: 1, t: [] }; S.placed = Date.now(); delete S.redo; S.place = { step: 0 }; S.today = null; save(); go('today'); show(); };
  }
  function ask(ids, end, track) { const i = P.r.length; if (i >= ids.length) return end(); question(app, BY[ids[i]], (ok, box) => { P.r.push(ok ? 1 : 0); if (track && !ok) P.wrong = [...(P.wrong || []), ids[i]]; save(); box.innerHTML = `<h2>${ok ? 'Right.' : 'Not that one.'}</h2><button class="go wide" id="nx">Next</button>`; $('#nx').onclick = () => P.r.length >= ids.length ? end() : show(); $('#nx').scrollIntoView({ block: 'end' }); }); }
  return { title: P.step && P.step < 7 ? 'Placement check' : 'Cube Coach', back: null };
};
$('#gear').onclick = () => go('options');
show();
