# rubix-cube

**Cube Coach**: a one-page phone app that goes from the beginner's method to full CFOP, stage by stage.

- `src/` page source: `sim.js` (cube simulator), `data.js` (all algorithms), `setups.js` (generated drill setups), `cross.js` (exact cross solver), `content.js` (lessons, tests, finger tricks), `cube3d.js` (3D cube), `app.js`, `style.css`
- `node tools/build.mjs [stages]` writes `dist/index.html`, one self-contained page
- `tools/test.sh [groups]` runs every check in parallel: algorithms and setups in the simulator, then browser tests at iPhone sizes (needs Playwright)
- `tools/gen-setups.mjs` regenerates `src/setups.js` with an independent solver (needs `npm i cubejs`, path in `CUBEJS`)

Every algorithm and setup is simulated before it ships. A failing one stops the checks.
