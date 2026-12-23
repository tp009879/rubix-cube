// All algorithms. [name, alg, why/look-for text, extra]. Every line is checked by tools/verify.mjs.
// {C} = cross colour name, {T} = top colour name.
const SETS = {
  cross: { title: 'Cross moves', kind: 'cross', groups: [
    ['One edge left', [
      ['Edge on top, {C} up', 'F2', 'The side colour already matches the center, so a half turn drops it straight down. Fastest case there is.'],
      ['Edge on top, {C} facing you', "U' R' F R", 'Dropping it now would leave it flipped. Move it to the right, tip it into the front, then R puts back the cross edge that R\' borrowed.'],
      ['Edge in the front right', 'F', 'With {C} on the right-hand side, one turn of the front carries it down.'],
      ['Edge in the front left', "F'", 'The mirror of the last one. {C} faces left, so the front turns the other way.'],
      ['Front right, wrong way round', "D R' D'", '{C} faces you, so F alone would flip it. Turn the bottom until the gap is on the right, swing the edge in with R\', and turn the bottom back.'],
      ['Front left, wrong way round', "D' L D", 'The mirror. Bring the gap to the left, swing the edge in with L, turn the bottom back.']
    ]],
    ['Tricky ones', [
      ['In place but flipped', "F' D R' D'", 'F\' takes it out to the front right. Now it is the "wrong way round" case, so finish with D R\' D\'.'],
      ['Whole cross turned', 'D', 'All four edges are right next to each other. One turn of the bottom fixes them all, so always check this before you start moving edges.'],
      ['Turn the bottom to meet it', "D' R D", 'The edge waits at the back right with {C} facing away from you. Move the gap to the right side, bring the edge down with R, and turn the bottom back.'],
      ['Two edges at once', "R2 F2", 'Both edges sit on top with {C} up over their own centers. Two half turns, no planning between them.']
    ]]
  ]},
  basic: { title: 'Basic inserts', kind: 'f2l', groups: [
    ['Joined pair', [
      ['Joined pair, front right', "U R U' R'", 'The pair is already joined. U moves it out of the way, R opens the slot, U\' brings it back over the slot, R\' closes it.', 'FR'],
      ['Joined pair, front left', "U' L' U L", 'Same idea with the left hand: move away, open, bring back, close.', 'FL'],
      ['Joined pair, back right', "U' R' U R", 'R\' opens the back slot. The hand stays on the right; only the turn direction changes.', 'BR'],
      ['Joined pair, back left', "U L U' L'", 'L opens the back left slot. No need to turn the whole cube.', 'BL']
    ]],
    ['Split pair', [
      ['Split pair, front right', "R U R'", 'R lifts the slot open, U joins corner and edge above it, R\' drops both in.', 'FR'],
      ['Split pair, front left', "L' U' L", 'The left-hand mirror: open, join, close.', 'FL'],
      ['Split pair, back right', "R' U' R", 'R\' opens the back slot, U\' joins the pair, R closes it.', 'BR'],
      ['Split pair, back left', "L U L'", 'L opens the back left slot, U joins the pair, L\' closes it.', 'BL']
    ]],
    ['{C} on top', [
      ['{C} up, front right', "R U2 R' U' R U R'", 'With {C} facing up the corner cannot go straight in. The first three moves tip it onto its side, U\' lines it up, and the last three are the split pair insert.', 'FR'],
      ['{C} up, front left', "L' U2 L U L' U' L", 'Tip the corner over, line it up, finish with the left-hand split pair insert.', 'FL'],
      ['{C} up, back right', "R' U2 R U R' U' R", 'Tip, line up, finish with the back right split pair insert.', 'BR'],
      ['{C} up, back left', "L U2 L' U' L U L'", 'Tip, line up, finish with the back left split pair insert.', 'BL']
    ]]
  ]},
  f2l: { title: 'All 41 F2L cases', kind: 'f2l', groups: [
    ['The four quick inserts', [
      ['F2L 1', "U (R U' R')", 'Corner and edge are already joined. Move the pair away, open the slot, bring it back, close.'],
      ['F2L 2', "U' (F' U F)", 'The joined pair again, going in through the front face instead of the right. Same idea, other door.'],
      ['F2L 3', "(F' U' F)", 'A split pair going in through the front. F\' opens the slot, U\' joins the two pieces, F closes.'],
      ['F2L 4', "(R U R')", 'A split pair going in from the right. R opens, U joins, R\' closes.']
    ]],
    ['Move one piece out of the way', [
      ['F2L 5', "U' (R U R') U2 (R U' R')", 'R turns the corner down out of the way, U slides the edge past, and R\' brings the corner up right beside it. Now they are joined, so insert them.'],
      ['F2L 6', "U (F' U' F) U2 (F' U F)", 'The front-face mirror of F2L 5: hide the corner, slide the edge, bring the corner up joined, insert.'],
      ['F2L 7', "U' (R U2 R') U2 (R U' R')", 'Like F2L 5, but the edge is one turn further away, so the first spin is U2.'],
      ['F2L 8', "U (F' U2 F) U2 (F' U F)", 'The mirror of F2L 7 through the front face.'],
      ['F2L 9', "U' (R U' R') U (F' U' F)", 'Hide the corner, bring the edge to the front, and the pieces come out as a split pair for the front insert.'],
      ['F2L 10', "U' (R U R') U (R U R')", 'Hide the corner, bring the edge round, and they come out as a split pair for the right insert.'],
      ['F2L 11', "U' (R U2 R') U (F' U' F)", 'Same plan as F2L 9 with a U2, because the edge starts further round.'],
      ['F2L 14', "U' (R U' R') U (R U R')", 'Same plan as F2L 10, with the middle turn going the other way.'],
      ['F2L 13', "U (F' U F) U' (F' U' F)", 'The mirror of F2L 14 through the front face.']
    ]],
    ['Side by side but wrong', [
      ['F2L 12', "(R' U2) (R2 U R2) (U R)", 'The pieces touch, but not correctly. R\' tips the corner down, U2 slides the edge round, and R2 brings the corner up beside it, joined. The back right pair is borrowed and returned.', { alt: "U (F' U2 F) U' (R U R')" }],
      ['F2L 15', "(F' U F) U2 (R U R')", 'F\' U F pulls the two apart, U2 lines them up as a split pair, and the normal insert finishes.', { alt: "(R U R') U2 (R U' R') U (R U' R')" }],
      ['F2L 16', "(R U' R') U2 (F' U' F)", 'The first three moves separate the pieces, U2 lines them up, then the front split pair insert.']
    ]],
    ['{C} on top', [
      ['F2L 17', "(R U2 R') U' (R U R')", 'The first three moves tip the corner onto its side. U\' lines it up and the split pair insert finishes.'],
      ['F2L 18', "(F' U2 F) U (F' U' F)", 'The mirror of F2L 17 through the front face.'],
      ['F2L 19', "U (R U2 R') U (R U' R')", 'R tucks the edge into the right side, U2 swings the corner over, and they join. Then insert the joined pair.'],
      ['F2L 20', "U' (F' U2 F) U' (F' U F)", 'The mirror of F2L 19 through the front face.'],
      ['F2L 21', "U2 (R U R') U (R U' R')", 'Same idea as F2L 19. U2 sets it up, R tucks the edge in, and one U joins the corner to it.'],
      ['F2L 22', "(F' U F) U2 (F' U' F)", 'Tip the corner over through the front, U2, then the front split pair insert.'],
      ['F2L 23', "U (R U' R' U') (R U' R' U) (R U' R')", 'The edge sits right on the corner, so there is no quick join. Drop the corner into the slot, lift it out with the edge, insert.'],
      ['F2L 24', "F (U R U' R') F' (R U' R')", 'F turns the corner down while U and R bring the edge to it. After F\' the joined pair is on top and goes in from the right.']
    ]],
    ['Corner already in the slot', [
      ['F2L 25', "U' (R' F R F') (R U R')", 'Send the edge to the back, then the R\' F R F\' trigger lifts the corner out and leaves a split pair.'],
      ['F2L 26', "U (R U' R') U' (F' U F)", 'Bring the edge over, lift the corner out so they join, then insert the pair through the front.'],
      ['F2L 27', "(R U' R') U (R U' R')", 'R lifts the corner, U\' swings it onto the edge, R\' brings the joined pair out. Then a normal insert.'],
      ['F2L 28', "(R U R' U') (F R' F' R)", 'R lifts the corner onto the edge, so they join on move 1. The rest carries the pair down without breaking it.'],
      ['F2L 29', "(F' U' F) U (F' U' F)", 'Lift the corner out through the front, U lines it up as a split pair, insert.'],
      ['F2L 30', "(R U R') U' (R U R')", 'Lift the corner out from the right, U\' lines it up as a split pair, insert.']
    ]],
    ['Edge already in the slot', [
      ['F2L 31', "U' (R' F) (R F') (R U' R')", 'The pair is joined but upside down. The trigger brings both out, still joined, ready for a normal insert.'],
      ['F2L 32', "(U R U' R') (U R U' R') (U R U' R')", 'The joined pair insert, three times in a row. The pieces finally join during the third one.'],
      ['F2L 33', "U' (R U' R') U2 (R U' R')", 'Turn the corner down while the edge comes out. They join on the way up. Then U2 and the joined pair insert.'],
      ['F2L 34', "U' (R U2 R') U (R U R')", 'Turn the corner down while the edge comes out, and they come up as a split pair.'],
      ['F2L 35', "U2 (R U' R') U' (F' U' F)", 'Send the corner to the back, lift the edge out, line them up, and use the front split pair insert.'],
      ['F2L 36', "U (F' U' F) U' (R U R')", 'Lift the edge out through the front, U\' lines them up as a split pair, insert from the right.']
    ]],
    ['Both in the slot but wrong', [
      ['F2L 37', "(R2 U2) (F R2 F') (U2 R' U R')", 'The corner is right and the edge is flipped. The middle part turns the edge over while the corner waits; they join near the end.', { alt: "(R' F R F') (R U' R') U (R U' R') U2 (R U' R')" }],
      ['F2L 38', "(R U' R' U') (R U R') U2 (R U' R')", 'Take both out, hide the corner, bring the edge round so they join, then insert.'],
      ['F2L 39', "(R U' R') U (R U2 R') U (R U' R')", 'The first three moves take both out with {C} on top. That is F2L 19, so finish it the same way.'],
      ['F2L 40', "(r U' r') U2 (r U r') (R U R')", 'The wide turns lift both out and flip the edge. What is left is the split pair insert.'],
      ['F2L 41', "(R U' R') (r U' r') U2 (r U r')", 'Take both out, then the wide turns flip the edge and join the pair before the last insert.']
    ]]
  ]},
  eo: { title: '2-look OLL: edges', kind: 'oll', only: 'edges', groups: [['Make the top cross', [
    ['Line', "F (R U R' U') F'", 'Two edges up, straight across. Hold the line left to right.', { grip: 'Start with your right thumb on the front. Pull F with the right index finger.' }],
    ['L shape', "f (R U R' U') f'", 'Two edges up, making a corner. Hold the L so its arms point to the front and the right.', { grip: 'f turns the front two layers. It is the same trigger as the line, with a thicker F.' }],
    ['Dot', "F (R U R' U') F' f (R U R' U') f'", 'No edges up. Do the line algorithm, then the L shape algorithm. Any side can face you.', { grip: 'No pause in the middle: F\' and f follow each other with the same hand.' }]
  ]]]},
  oc: { title: '2-look OLL: corners', kind: 'oll', groups: [['Turn the corners up', [
    ['Sune', "(R U R' U) (R U2 R')", 'One corner is up. Hold it at the front left; the corner next to it at the front right shows {T} facing you.', { grip: 'All right hand. Keep the same grip the whole way.' }],
    ['Antisune', "(R U2 R' U') (R U' R')", 'One corner is up. Hold it at the back right; this is Sune played backwards.', { grip: 'Start with a double flick, then two left-index flicks.' }],
    ['H', "F (R U R' U') (R U R' U') (R U R' U') F'", 'No corners up, and two pairs of headlights facing opposite ways. Hold the headlights front and back.', { grip: 'The same trigger three times. Count them out loud at first.' }],
    ['Pi', "(R U2) (R2 U' R2 U' R2) (U2 R)", 'No corners up, and one pair of headlights. Hold the headlights on the left.', { grip: 'Relax your wrist between the R2 turns and let U\' come from the left index finger.' }],
    ['Headlights', "(R2 D) (R' U2 R) (D' R' U2 R')", 'Two corners up side by side at the back, with headlights facing you.', { grip: 'D is pulled by the left ring finger and D\' by the right ring finger.' }],
    ['Chameleon', "(r U R' U') (r' F R F')", 'Two corners up side by side on the right. The other two face front and back.', { grip: 'Start with a wide r grip. It feels like two triggers back to back.' }],
    ['Bowtie', "F' (r U R' U') (r' F R)", 'Two corners up on a diagonal. Hold the front right corner so its {T} sticker faces you.', { grip: 'Push F\' with the right thumb, then go straight into the wide trigger.' }]
  ]]]},
  pc: { title: '2-look PLL: corners', kind: 'pll', only: 'corners', groups: [['Put the corners in place', [
    ['Headlights (T)', "(R U R' U') (R' F) (R2 U' R') (U' R U) (R' F')", 'One side has two matching corners. Hold that side on the left.', { grip: 'Start with the thumb in front. After R2, keep turning in the same direction.' }],
    ['Diagonal (Y)', "F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')", 'No side has matching corners. Any side can face you.', { grip: 'Two halves: the first ends at F\'. Learn them apart, then join them.' }]
  ]]]},
  pe: { title: '2-look PLL: edges', kind: 'pll', groups: [['Put the edges in place', [
    ['Ua', "M2 U (M U2) M' U M2", 'One solid side: hold it at the back. Three edges move in a circle, and this one moves them counterclockwise.', { grip: 'Flick M2 with the ring finger then the middle finger. U comes from the right index finger.' }],
    ['Ub', "M2 U' (M U2) M' U' M2", 'One solid side at the back. Same shape as Ua, but the edges move clockwise.', { grip: 'Same as Ua, with U\' from the left index finger.' }],
    ['H', "(M2 U) (M2 U2) (M2 U) M2", 'No solid side. Every edge belongs on the opposite side.', { grip: 'Keep the double flick going and do not squeeze the outer layers.' }],
    ['Z', "(M' U) (M2 U) (M2 U) (M' U2) M2", 'No solid side. Edges swap with the one next to them. Hold it so the front edge swaps with the left edge.', { grip: 'Pull M\' from underneath with the ring finger.' }]
  ]]]},
  pll: { title: 'Full PLL', kind: 'pll', groups: [
    ['You know these from 2-look', [
      ['T', "(R U R' U') (R' F) (R2 U' R') (U' R U) (R' F')", '', { grip: 'Start with the thumb in front. After R2, keep turning in the same direction.' }],
      ['Y', "F (R U' R' U') (R U R' F') (R U R' U') (R' F R F')", '', { grip: 'Two halves that meet at F\'.' }],
      ['Ua', "M2 U (M U2) M' U M2", '', { grip: 'Double flick each M2: ring finger, then middle finger.' }],
      ['Ub', "M2 U' (M U2) M' U' M2", '', { grip: 'Same as Ua, with U\' from the left index finger.' }],
      ['H', "(M2 U) (M2 U2) (M2 U) M2", '', { grip: 'Keep a loose grip so the middle slice moves freely.' }],
      ['Z', "(M' U) (M2 U) (M2 U) (M' U2) M2", '', { grip: 'Pull M\' from underneath with the ring finger.' }]
    ]],
    ['J and A: short and common', [
      ['Jb', "(R U R' F') (R U R' U') (R' F) (R2 U' R')", '', { grip: 'This is the T algorithm with its last part moved to the front.' }],
      ['Ja', "x (R2 F R F') (R U2) (r' U r) U2 x'", '', { grip: 'Roll the cube up for x as you take your grip, and stay there until the end.' }],
      ['Aa', "x (R' U R') D2 (R U' R') D2 R2 x'", '', { grip: 'D2 is a double pull from the left hand while the right hand stays still.' }],
      ['Ab', "x (R2 D2) (R U R') D2 (R U' R) x'", '', { grip: 'This is Aa played backwards. Learn them on different days.' }]
    ]],
    ['R and F: one bar or one headlight', [
      ['Ra', "(R U' R' U') (R U R D) (R' U' R D') (R' U2 R')", '', { grip: 'D from the left ring finger, D\' from the right ring finger.' }],
      ['Rb', "(R2 F) (R U R U') (R' F' R) (U2 R' U2 R)", '', { grip: 'The two U2 turns near the end are double flicks with the same hand.' }],
      ['F', "(R' U' F') (R U R' U') (R' F) (R2 U' R' U') (R U R' U R)", '', { grip: 'There is a T algorithm hiding in the middle. Start with the thumb underneath.' }]
    ]],
    ['The four G cases', [
      ['Ga', "(R2 U R' U R' U' R U' R2) (U' D) (R' U R D')", '', { grip: 'Turn U\' and D together: left index on top, left ring finger below.' }],
      ['Gb', "(R' U' R U D') (R2 U R' U R U' R U' R2 D)", '', { grip: 'U and D\' go together: right index on top, right ring finger below.' }],
      ['Gc', "(R2 U' R U' R U R' U R2) (U D') (R U' R' D)", '', { grip: 'Ga with every turn reversed. U and D\' go together.' }],
      ['Gd', "(R U R' U' D) (R2 U' R U' R' U R' U R2 D')", '', { grip: 'Gb with every turn reversed. U\' and D go together.' }]
    ]],
    ['V, E and N: rare or long', [
      ['V', "(R' U R' U') y (R' F' R2 U') (R' U R' F) (R F)", '', { grip: 'The y turn happens while you re-grip, so it costs almost nothing.', alt: "(R U2 R' D) (R U' R U' R U R2 D) (R' U' R D2)" }],
      ['E', "x' (R U' R' D) (R U R' D') (R U R' D) (R U' R' D') x", '', { grip: 'Four small loops. D from the left ring finger, D\' from the right ring finger.' }],
      ['Na', "(R U R' U) (R U R' F') (R U R' U') (R' F) (R2 U' R' U2) (R U' R')", '', { grip: 'It has the whole Jb algorithm inside. Learn Jb first.' }],
      ['Nb', "(R' U R U') (R' F' U' F) (R U R' F) (R' F' R U' R)", '', { grip: 'Start with the thumb underneath.' }]
    ]]
  ]},
  oll: { title: 'Full OLL', kind: 'oll', groups: [
    ['You know these from 2-look', [
      ['OLL 27', "(R U R' U) (R U2 R')", 'Sune.'], ['OLL 26', "(R U2 R' U') (R U' R')", 'Antisune.'],
      ['OLL 21', "F (R U R' U') (R U R' U') (R U R' U') F'", 'H.', { alt: "(R U2 R' U') (R U R' U') (R U' R')" }], ['OLL 22', "(R U2) (R2 U' R2 U' R2) (U2 R)", 'Pi.'],
      ['OLL 23', "(R2 D) (R' U2 R) (D' R' U2 R')", 'Headlights.', { alt: "(R2 D') (R U2 R') (D R U2 R)" }], ['OLL 24', "(r U R' U') (r' F R F')", 'Chameleon.'],
      ['OLL 25', "F' (r U R' U') (r' F R)", 'Bowtie.'], ['OLL 45', "F (R U R' U') F'", 'The line algorithm, used on the T shape.'],
      ['OLL 44', "f (R U R' U') f'", 'The L shape algorithm, used on the P shape.']
    ]],
    ['T, P and C shapes', [
      ['OLL 33', "(R U R' U') (R' F R F')", 'T shape. Two triggers you already know.'], ['OLL 43', "f' (L' U' L U) f", 'P shape. The left-hand mirror of OLL 44.'],
      ['OLL 31', "(R' U' F) (U R U' R') (F' R)", 'P shape.'], ['OLL 32', "(L U F') (U' L' U L) (F L')", 'P shape. The mirror of OLL 31.'],
      ['OLL 34', "(R U R2 U') (R' F R U) (R U' F')", 'C shape.'], ['OLL 46', "R' U' (R' F R F') U R", 'C shape. The trigger sits between R\' U\' and U R.']
    ]],
    ['Squares and small lightning', [
      ['OLL 5', "(r' U2) (R U R' U r)", 'Square. Start with a wide grip and end with one.'], ['OLL 6', "(r U2) (R' U' R U' r')", 'Square. The mirror of OLL 5.'],
      ['OLL 7', "(r U R' U) (R U2 r')", 'Small lightning. Sune with a wide r.'], ['OLL 8', "(r' U' R U') (R' U2 r)", 'Small lightning. The mirror of OLL 7.'],
      ['OLL 11', "r (U R' U) (R' F R F') (R U2 r')", 'Small lightning.'], ['OLL 12', "M' (R' U' R U' R' U2 R) (U' R r')", 'Small lightning.']
    ]],
    ['Fish and W shapes', [
      ['OLL 35', "(R U2) (R2 F R F') (R U2 R')", 'Fish.'], ['OLL 37', "(F R' F' R) (U R U' R')", 'Fish. Two triggers joined.'],
      ['OLL 9', "(R U R' U') (R' F) (R2 U R' U') F'", 'Fish.'], ['OLL 10', "(R U R' U) (R' F R F') (R U2 R')", 'Fish. Sune with a trigger in the middle.'],
      ['OLL 36', "(L' U' L U') (L' U L U) (L F' L' F)", 'W shape. Left hand.'], ['OLL 38', "(R U R' U) (R U' R' U') (R' F R F')", 'W shape. The mirror of OLL 36.']
    ]],
    ['Lines and big lightning', [
      ['OLL 51', "f (R U R' U') (R U R' U') f'", 'Line. OLL 44 with the trigger twice.'], ['OLL 52', "(R' F' U' F) (U' R U R' U R)", 'Line.'],
      ['OLL 55', "R' F (R U R U' R2) (F' R2 U') (R' U R U R')", 'Line.'], ['OLL 56', "(r U r') (U R U' R') (U R U' R') (r U' r')", 'Line.'],
      ['OLL 39', "(L F') (L' U' L U) (F U' L')", 'Big lightning.'], ['OLL 40', "(R' F) (R U R' U') (F' U R)", 'Big lightning. The mirror of OLL 39.']
    ]],
    ['Knight and awkward shapes', [
      ['OLL 13', "F (U R U' R2) (F' R U) (R U' R')", 'Knight move.'], ['OLL 14', "(R' F) (R U R') (F' R) (F U' F')", 'Knight move. The mirror of OLL 13.'],
      ['OLL 16', "(r U r') (R U R' U') (r U' r')", 'Knight move.'], ['OLL 15', "(r' U' r) (R' U' R U) (r' U r)", 'Knight move. The mirror of OLL 16.'],
      ['OLL 29', "(R U R' U') (R U' R') (F' U' F) (R U R')", 'Awkward shape.'], ['OLL 30', "(F R' F) (R2 U' R' U') (R U R' F2)", 'Awkward shape.'],
      ['OLL 41', "(R U R' U) (R U2 R') F (R U R' U') F'", 'Awkward shape. Sune, then the line algorithm.'], ['OLL 42', "(R' U' R U') (R' U2 R) F (R U R' U') F'", 'Awkward shape. Sune with every turn reversed, then the line algorithm.']
    ]],
    ['L shapes', [
      ['OLL 47', "F' (L' U' L U) (L' U' L U) F", 'L shape. Left hand.'], ['OLL 48', "F (R U R' U') (R U R' U') F'", 'L shape. The mirror of OLL 47.'],
      ['OLL 49', "(r U' r2) (U r2 U r2) (U' r)", 'L shape. All wide turns.'], ['OLL 50', "(r' U r2) (U' r2 U' r2) (U r')", 'L shape. The mirror of OLL 49.'],
      ['OLL 53', "(r' U' R U') (R' U R U') (R' U2 r)", 'L shape.'], ['OLL 54', "(r U R' U) (R U' R' U) (R U2 r')", 'L shape. The mirror of OLL 53.']
    ]],
    ['All corners up', [
      ['OLL 28', "(r U R' U') (r' R U) (R U' R')", 'Two edges next to each other need turning.'], ['OLL 57', "(R U R' U') M' (U R U' r')", 'Two edges across from each other need turning.']
    ]],
    ['Dots', [
      ['OLL 1', "(R U2 R2) (F R F' U2) (R' F R F')", 'Dot.'], ['OLL 2', "(r U r' U2) (r U2 R' U2) (R U' r')", 'Dot.', { alt: "F (R U R' U') F' f (R U R' U') f'" }],
      ['OLL 3', "(r' R2 U R' U) (r U2 r' U M')", 'Dot.'], ['OLL 4', "M (U' r U2 r') (U' R U' R' M')", 'Dot. The mirror of OLL 3.'],
      ['OLL 17', "(F R' F' R2) (r' U R U' R' U' M')", 'Dot.'], ['OLL 18', "(r U R' U) (R U2 r2) (U' R U' R') (U2 r)", 'Dot. OLL 7, then OLL 8.'],
      ['OLL 19', "(r' R U) (R U R' U') (M' R' F R F')", 'Dot.'], ['OLL 20', "(r U R' U') M2 (U R U' R') (U' M')", 'The rarest one: every corner is up and no edge is.']
    ]]
  ]}
};
