// Exact cross solver: breadth-first over every position of the four cross edges (190,080 states).
const CrossSolver = (() => {
  const FL = 'URFDLB', mv = [];
  for (const f of FL) for (const n of [1, 2, 3]) mv.push([f, n]);
  // edge state = one of 24 (position, facing); tracked by its cross-colour sticker
  const S24 = [], id = {};
  for (const st of solved()) if (kind(st.h) === 2) { id[st.p + '|' + st.n] = S24.length; S24.push(st); }
  const T = mv.map(m => S24.map(st => { const c = { p: st.p, n: st.n }; apply([c], [m]); return id[c.p + '|' + c.n]; }));
  const goal = CROSS.map(h => id[h + '|' + [0, -1, 0]]);
  const enc = a => a[0] + 24 * (a[1] + 24 * (a[2] + 24 * a[3]));
  let dist = null;
  function build() {
    if (dist) return; dist = new Int8Array(331776).fill(-1);
    let fr = [enc(goal)]; dist[fr[0]] = 0;
    for (let d = 1; fr.length; d++) { const nx = [];
      for (const c of fr) { const a = c % 24, b = (c / 24 | 0) % 24, e = (c / 576 | 0) % 24, g = c / 13824 | 0;
        for (const t of T) { const k = t[a] + 24 * (t[b] + 24 * (t[e] + 24 * t[g])); if (dist[k] < 0) { dist[k] = d; nx.push(k); } } }
      fr = nx; }
  }
  const read = s => CROSS.map(h => { const st = s.find(x => x.c === 'D' && eq(x.h, h)); return id[st.p + '|' + st.n]; });
  const COST = { U: 0, R: 0, L: 1, D: 1, F: 2, B: 5 };   // prefer comfortable turns among equally short answers
  function solve(s) {
    build(); const start = read(s), out = []; let best = null;
    const go = (a, path, cost) => { const d = dist[enc(a)]; if (best && cost >= best.cost) return;
      if (!d) { best = { path: [...path], cost }; return; }
      mv.forEach((m, i) => { const l = path[path.length - 1]; if (l && l[0] === m[0]) return; const b = a.map(v => T[i][v]); if (dist[enc(b)] === d - 1) { path.push(m); go(b, path, cost + COST[m[0]] + (m[1] === 2 ? .5 : 0)); path.pop(); } }); };
    go(start, [], 0); return fmt(best.path);
  }
  const length = s => { build(); return dist[enc(read(s))]; };
  const counts = () => { build(); const c = []; for (const d of dist) if (d >= 0) c[d] = (c[d] || 0) + 1; return c; };
  return { solve, length, counts };
})();
