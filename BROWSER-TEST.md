# Parent browser test — Embervale (run 2026-12-01 10:52 WIB)

Independent parent verification that the game runs in a real browser, not just
in simulation.

## Browser run (1 Dec 2026 ~11:24 WIB / 04:24 UTC)

- Served `game/` with `node serve.ts` (http://localhost:8080, index 200).
- Ran Playwright `chromium_headless_shell` (headless Chromium), 1280x800,
  `--virtual-time-budget=5000`, `--enable-logging=stderr`.
- Title screen (`/`): renders — EMBERVALE title, intro text, controls,
  "Best: survived 0 nights". Screenshot: `/tmp/embervale-title.png`.
- Night shot (`/?shot=night&seed=7`): renders identically to the builder's
  `screenshots/2-night.jpg` — same state (Day 3 of 5, Night 20:38, Health 71,
  Hunger 54, 3 gloomhounds near, Torch lit 58s, same wolf positions and pack
  counts). This proves the screenshots are genuine renders of the game code.
- Console: **0 uncaught errors, 0 failed loads, 0 net errors** (grep for
  `uncaught|console.*error|failed to load|net::ERR` over both runs: no matches).

## Logic + hand-in

- `node test/simulate.mjs`: 18/18 PASS (world gen, harvest, crafting, meal
  needs fire, wolves approach at night, fear fire, bites damage HP, 5 days
  elapse, player stays in world).
- `main.ts` run 2x with `MAKEFUN_OUTPUT_DIR` to separate dirs: outputs
  byte-identical (`diff -r` empty); dossier.json 390,299 bytes (< 1.5 MiB);
  game/ 11 files, 63,977 bytes; 4 screenshots JPEG 1280x800, 55-67 KiB each
  (< 256 KiB); no external references in game/.
- `grade-local` cannot run for this program/v1 kit (scorer not published in
  the kit; the house grades it from its competition directory) — a kit
  limitation, not an entry failure.
