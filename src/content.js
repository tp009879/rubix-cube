// Stages, lessons and tests. {C} cross colour, {T} top colour, {F} front, {R} right, {L} left, {B} back.
const STAGES = [
  { n: 1, title: 'Cross', goal: 'Solve the cross on the bottom, planned before you start, in 8 moves or fewer.', sets: ['cross'],
    tests: [{ id: '1', kind: 'cross', n: 10, k: 8, text: 'Plan for 15 seconds or less, then finish the cross in 8 moves or fewer. Do it 8 times out of 10.' }],
    lesson: [
      ['Build it on the bottom', 'Hold the {C} center on the bottom and leave it there. You never flip the cube after the cross, and you can already see the pieces you need next.', { alg: "F' D R' D'", k: 'cross', v: [-30, -28] }],
      ['Every edge has two colors', 'A cross edge is right only when {C} points down and its other color matches the center beside it. Here the {C} and {F} edge goes under the {F} center.', { alg: 'F2', k: 'cross' }],
      ['Good way up, or not', 'An edge on top with {C} facing up drops in with one half turn. If {C} faces sideways, dropping it leaves it flipped. That edge needs a few more moves, so spot it early.', { alg: "U' R' F R", k: 'cross' }],
      ['Order matters more than centers', 'Going round the bottom, the side colors run {F}, {R}, {B}, {L}. Put edges in the right order next to each other first. If the whole cross ends up turned, one move of the bottom fixes all four.', { alg: "D'", k: 'cross', v: [-30, -28] }],
      ['Use the 15 seconds', 'Find all four {C} edges first. Plan the two easiest as one idea, then add the third, then the last. Say the moves in your head and picture where the other edges go. Planning two edges well beats guessing four.', { alg: "R2 F2", k: 'cross' }],
      ['Eight is always enough', 'Every cross can be solved in 8 moves or fewer, and about 4 out of 5 need 6 or fewer. After each practice cross, the app shows a shortest answer. Look for the one move you wasted.', { setup: "F' R D2 L F2 U", solve: 1, k: 'cross', v: [-34, 10] }]
    ] },
  { n: 2, title: 'F2L basics', goal: 'Put a corner and its edge in together, in any slot, with either hand.', sets: ['basic'],
    tests: [{ id: '2', kind: 'case', sets: ['basic'], n: 10, k: 8, sec: 5, text: 'Insert a basic pair in whichever slot comes up, without turning the whole cube, in 5 seconds or less. Do it 8 times out of 10.' }],
    lesson: [
      ['Two pieces, one trip', 'The beginner\'s method solves a corner, then an edge. F2L joins them on top and inserts both at once. Four pairs finish the first two layers.', { alg: "U R U' R'", k: 'f2l' }],
      ['Find the partner', 'Pick a corner that has {C} on it. Its other two colors name the slot. The edge with those same two colors, and no {T}, is its partner.', { alg: "R U R'", k: 'f2l' }],
      ['Insert 1: joined pair', 'The two pieces already touch and their colors match. Move the pair away, open the slot, bring it back, close: U R U\' R\'.', { alg: "U R U' R'", k: 'f2l' }],
      ['Insert 2: split pair', 'The corner sits above the slot and the edge is across from where it should be. Open, join, close: R U R\'.', { alg: "R U R'", k: 'f2l' }],
      ['Insert 3: {C} on top', 'A corner with {C} facing up cannot go straight in. Tip it over first with R U2 R\', then U\' and it becomes insert 2.', { alg: "R U2 R' U' R U R'", k: 'f2l' }],
      ['Left slot, left hand', 'The front left slot is a mirror. The left hand does what the right hand did, and every turn goes the other way.', { alg: "U' L' U L", k: 'f2l', slot: 'FL' }],
      ['Back slots, no rotating', 'For the back right slot, the right hand turns R\' to open and R to close. For the back left, the left hand uses L and L\'. Turning the whole cube costs time and makes you search again.', { alg: "R' U' R", k: 'f2l', slot: 'BR' }]
    ] },
  { n: 3, title: 'All 41 F2L cases', goal: 'Know a clean answer for every way a pair can start.', sets: ['f2l'],
    tests: [{ id: '3', kind: 'case', sets: ['f2l'], n: 20, k: 17, sec: 7, text: 'Solve whichever pair comes up, front right or front left, without looking it up, in 7 seconds or less. Do it 17 times out of 20.' }],
    lesson: [
      ['41 cases, a few endings', 'You are not learning 41 separate tricks. Almost every case is a short setup that ends in a joined pair or split pair insert. Watch for the moment the pair joins.', { alg: "U' (R U R') U2 (R U' R')", k: 'f2l' }],
      ['Look at the two top colors', 'With both pieces on top and {C} facing sideways, compare the colors that face up. The same color usually means join them side by side. Different colors mean make a split pair. (If the pieces already touch the wrong way, separate them first.)', { alg: "U' (R U R') U (R U R')", k: 'f2l' }],
      ['Hide one, move the other', 'To change how two pieces sit, turn one down out of the way, move the top, then bring it back up. Nearly every setup is this one trick.', { alg: "U' (R U2 R') U2 (R U' R')", k: 'f2l' }],
      ['Stuck in a slot', 'If a piece is in a slot but wrong, use an insert to take it out first. Aim to bring it out in a useful spot, not just anywhere.', { alg: "(R U' R') U (R U' R')", k: 'f2l' }],
      ['Give back what you borrow', 'R opens a finished slot for a moment. R\' must close it. If you ever lose a finished pair, look for a turn you did not undo.', { alg: "(R U' R') U2 (F' U' F)", k: 'f2l' }]
    ] },
  { n: 4, title: '2-look OLL and PLL', goal: 'Finish the last layer in four short looks with 16 algorithms.', sets: ['eo', 'oc', 'pc', 'pe'],
    tests: [{ id: '4a', kind: 'case', sets: ['eo', 'oc'], n: 10, k: 9, sec: 6, name: 'OLL part', text: 'Recognize and solve the 2-look OLL case in 6 seconds or less, 9 times out of 10.' },
      { id: '4b', kind: 'case', sets: ['pc', 'pe'], n: 10, k: 9, sec: 6, name: 'PLL part', text: 'Recognize and solve the 2-look PLL case in 6 seconds or less, 9 times out of 10.' }],
    lesson: [
      ['Four looks', 'First turn the top edges up, then the top corners. Now the top is all {T}. Then put the corners in place, then the edges.', { alg: "F (R U R' U') F'", k: 'oll', only: 'edges' }],
      ['OLL look 1: edges', 'Ignore the corners. You will see a line, an L shape, or just the center. Hold it as shown, because the angle matters.', { alg: "f (R U R' U') f'", k: 'oll', only: 'edges' }],
      ['OLL look 2: corners', 'Count the corners that already face up. None: H or Pi. One: Sune or Antisune. Two: Headlights, Chameleon or Bowtie. Learn Sune first.', { alg: "(R U R' U) (R U2 R')", k: 'oll' }],
      ['PLL look 1: corners', 'Look for headlights: two corners on one side with the same color. One side has them: hold it on the left and do T. No side has them: do Y. Every side has them: the corners are done.', { alg: "(R U R' U') (R' F) (R2 U' R') (U' R U) (R' F')", k: 'pll', only: 'corners' }],
      ['PLL look 2: edges', 'One solid side means Ua or Ub, with that side at the back. No solid side means H or Z. After it, one turn of the top may finish the cube.', { alg: "M2 U (M U2) M' U M2", k: 'pll' }]
    ] },
  { n: 5, title: 'Lookahead', goal: 'Keep turning. Find the next pair while this one goes in.', sets: [],
    tests: [{ id: '5a', kind: 'slow', n: 5, k: 4, name: 'No-pause solves', text: 'Solve all four pairs slowly with no more than 2 pauses and 1 rotation. Do it 4 times out of 5.' },
      { id: '5b', kind: 'auto', name: 'F2L time', text: 'Average 15 seconds or less for F2L over your last 5 timed solves here.' }],
    lesson: [
      ['Pauses cost more than turns', 'Your hands already move fast enough. The time goes into stopping to search. Slow, steady turning with no stops beats fast turning with gaps.', { alg: "U R U' R' U' L' U' L", k: 'f2l', slot: 'two' }],
      ['Look away from your hands', 'Once you know the insert, you do not need to watch it. Start it, then move your eyes to the other pieces on top.', { alg: "R U R'", k: 'track' }],
      ['Know where pieces go', 'During an insert, the other top pieces move in a way you can predict. The Track quiz trains exactly this: where does the ringed corner end up?', { alg: "U R U' R'", k: 'track' }],
      ['Turn the cube less', 'Every rotation hides pieces you had already found. Use the left hand for left slots and R\' or L for back slots. When you have a choice, fill the back slots first, because the front ones are easier to see.', { alg: "L U L'", k: 'f2l', slot: 'BL' }],
      ['Practice slower than feels right', 'Pick a beat where you never have to stop. Keep that beat for a whole F2L. Raise it only when two solves in a row have no pauses.', { alg: "R' U' R U' R U R'", k: 'track' }]
    ] },
  { n: 6, title: 'Full PLL', goal: 'Finish the top layer in one look instead of two. 21 algorithms, 6 of which you know.', sets: ['pll'],
    tests: [{ id: '6', kind: 'case', sets: ['pll'], n: 20, k: 18, sec: 5, text: 'Recognize and solve whichever PLL comes up in 5 seconds or less, 18 times out of 20.' }],
    lesson: [
      ['One look instead of two', 'You already know 6 of the 21. Each new one replaces a two-step finish with one algorithm. Work through the groups in order: common and short first, rare and long last.', { alg: "(R U R' F') (R U R' U') (R' F) (R2 U' R')", k: 'pll' }],
      ['Look for bars first', 'A solid bar is a side with three matching stickers. Headlights are two matching corners with a different edge between. A block is a corner and edge that match. Those three clues name almost every case.', { alg: "x (R2 F R F') (R U2) (r' U r) U2 x'", k: 'pll' }],
      ['Learn it in pieces', 'Learn one chunk in brackets at a time, slowly, with your eyes on the cube. Then join the chunks. Ten slow, correct repeats teach more than fifty fast, messy ones.', { alg: "(R' U' F') (R U R' U') (R' F) (R2 U' R' U') (R U R' U R)", k: 'pll' }],
      ['Two or three at a time', 'Add new cases only when the last ones stick. Until a case is known, use your 2-look answer in timed solves. You are never stuck.', { alg: "(R2 U R' U R' U' R U' R2) (U' D) (R' U R D')", k: 'pll' }]
    ] },
  { n: 7, title: 'Full OLL', goal: 'Optional. Turn the whole top up in one look. 57 algorithms, 9 of which you know.', sets: ['oll'], optional: true,
    tests: [{ id: '7', kind: 'case', sets: ['oll'], n: 20, k: 18, sec: 5, text: 'Recognize and solve whichever OLL comes up in 5 seconds or less, 18 times out of 20.' }],
    lesson: [
      ['Worth it later', 'Full OLL saves one look per solve. Before you average close to 20 seconds, F2L and lookahead save far more, so do those first.', { alg: "(R U R' U') (R' F R F')", k: 'oll' }],
      ['Name the shape', 'Look only at the {T} on top and name the shape: T, P, C, square, lightning, fish, W, line, knight, L or dot. Then the stickers on the sides tell you which one of that shape it is.', { alg: "(r U R' U) (R U2 r')", k: 'oll' }],
      ['Learn them in mirror pairs', 'Many cases come in left and right versions. Learning both on the same day halves the work, and the notes tell you which ones are mirrors.', { alg: "(r' U' R U') (R' U2 r)", k: 'oll' }]
    ] }
];
// split targets for a 19.5 second solve; other goals keep the same proportions
const TARGET = { cross: 3, f2l: 10.5, ll: 6 };
const NOTATION = [
  ['The six faces', 'A letter alone means turn that face clockwise, as if you were looking straight at it.', ['R', 'L', 'U', 'D', 'F', 'B']],
  ['The other way', 'A mark after the letter means counterclockwise. Say it as "R prime".', ["R'", "L'", "U'", "D'", "F'", "B'"]],
  ['Half turns', 'A 2 means turn it twice. Direction does not matter.', ['R2', 'U2', 'F2']],
  ['Wide turns', 'A small letter means turn two layers together: the face and the slice next to it.', ['r', "r'", 'l', 'f', "f'"]],
  ['Middle slice', 'M is the slice between left and right. M turns the same way as L, and M\' the same way as R.', ['M', "M'", 'M2']],
  ['Whole cube', 'x, y and z turn the whole cube. x follows R, y follows U, z follows F. Avoid y during F2L.', ['x', 'y', 'z']]
];
const MOVEWORDS = { R: 'Right face', L: 'Left face', U: 'Top face', D: 'Bottom face', F: 'Front face', B: 'Back face', r: 'Right two layers', l: 'Left two layers', f: 'Front two layers', M: 'Middle slice', x: 'Whole cube, like R', y: 'Whole cube, like U', z: 'Whole cube, like F' };
// ---- finger tricks: each move described with the hand that suits the moves around it ----
const TRIGNAME = { "R U R' U'": 'The basic trigger', "R' F R F'": 'The sledgehammer', "L' U' L U": 'The left-hand trigger', "R U R' U R U2 R'": 'Sune' };
function fingerMoves(alg) { // [{ m: chunk, t: [one line per move] }]
  const chunks = []; const re = /\(([^)]*)\)|([^()\s]+)/g; let m, loose = [];
  const push = () => { if (loose.length) { chunks.push(loose.join(' ')); loose = []; } };
  while ((m = re.exec(alg))) { if (m[1]) { push(); chunks.push(m[1].trim()); } else loose.push(m[2]); } push();
  const all = chunks.flatMap((c, ci) => parse(c).map(mv => ({ mv, ci }))), hand = i => { for (let d = 0; d < all.length; d++) for (const j of [i - d, i + d]) { const k = all[j] && all[j].mv[0]; if (k && 'Rr'.includes(k)) return 0; if (k && 'Ll'.includes(k)) return 1; } return 0; };
  const out = chunks.map(c => ({ m: c, t: [] }));
  all.forEach(({ mv: [k, n], ci }, i) => { const left = hand(i), H = left ? 'left' : 'right', O = left ? 'right' : 'left', q = n === 3 ? "'" : n === 2 ? '2' : '', nm = k + q; let t;
    if (k === 'R') t = n === 1 ? 'right wrist up' : n === 3 ? 'right wrist down' : 'half turn with the right wrist';
    else if (k === 'L') t = n === 3 ? 'left wrist up' : n === 1 ? 'left wrist down' : 'half turn with the left wrist';
    else if (k === 'r') t = (n === 1 ? 'right wrist up' : n === 3 ? 'right wrist down' : 'right wrist half turn') + ' (two layers)';
    else if (k === 'l') t = (n === 3 ? 'left wrist up' : n === 1 ? 'left wrist down' : 'left wrist half turn') + ' (two layers)';
    else if (k === 'U') t = n === 1 ? 'right index flicks U' : n === 3 ? "left index flicks U'" : `U2 with the ${H} index then middle finger`;
    else if (k === 'D') t = n === 1 ? 'left ring finger pulls D' : n === 3 ? "right ring finger pulls D'" : 'left hand double-pulls D2';
    else if (k === 'F') t = n === 2 ? `two quick pulls for F2` : (n === 1) !== !!left ? `${H} index pulls ${nm}` : `${H} thumb pushes ${nm}`;
    else if (k === 'B') t = n === 2 ? 'two quick pulls behind for B2' : n === 1 ? 'left index reaches behind for B' : "right index reaches behind for B'";
    else if (k === 'f') t = n === 1 ? 'right hand turns two layers for f' : "turn them back for f'";
    else if (k === 'M') t = n === 3 ? "ring finger pulls M' from underneath" : n === 2 ? 'ring finger then middle finger for M2' : 'push M down at the front with a thumb';
    else t = k === 'x' ? (n === 1 ? 'roll the front of the cube up (x)' : "roll the cube back down (x')") : k === 'y' ? 'turn the whole cube (y)' : 'turn the whole cube';
    out[ci].t.push(t); });
  return out;
}
function fingers(alg) {
  return fingerMoves(alg).map(o => { const s = o.t.join(', '), nm = TRIGNAME[o.m]; return { m: o.m, t: (nm ? nm + ': ' : '') + (nm ? s : s[0].toUpperCase() + s.slice(1)) + '.' }; });
}
