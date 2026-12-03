# Word Twist — Round 2 improvement notes

Round 1 entry: commit `23bf16b3624483d4cb984e809f526cc03ccc19b4`,
submission `01a23872-975e-7632-9dae-35d6c9cad5df` (checked, 14 passed / 0 failed
locally). Round 1 is unjudged (blind rounds); this revision is prepared for
the round-2 slot, which opens **2026-12-04 10:46:48 +07** (cutoff
2026-12-04T03:46:48Z). **Do not submit before then** — Force_Last means the
newest entry replaces round 1.

## Why these changes

The judge sees only the screenshot contact sheet plus the source outline
(file names + first declarations). So every improvement below is either
visible in a screenshot or visible as a named function/file in the outline.
No invisible-only feature was added.

## What changed (round 2)

1. **Cover now plays the game at a glance** (`ui.js` `startScreen`, `style.css`
   `.ladder-demo`): a real ladder, COLD → CORD → CARD → WARD → WARM, with the
   one changed letter lit per step, on the start screen. Before, the cover
   only described the twists; now it shows one.
2. **40 puzzles, not 35** (`puzzles.js`): +SAND→LAND (CHANGE, par 1),
   +OLD→GOLD (ADD, par 1), +NOTE→TONE (SWAP, par 1), +BOOK→FISH (CHANGE,
   par 6), +MOON→STAR (CHANGE, par 6). Tiers are now 11 / 13 / 16.
   Every puzzle's `par` equals the BFS-shortest path over the word list —
   verified by `/tmp/verify-puzzles.mjs` (40/40 ok, 0 bad), including the
   35 round-1 puzzles.
3. **Undo** (`game.js` `undoStep`, `ui.js`, `main.js`, key `U`): step back one
   word in the chain, refunding its +20. A wrong turn is a dead end, not a
   ruined puzzle — before, the only escape was Skip or restart. Button
   disables itself at the start word.
4. **Tier progress bar + par pips** (`ui.js` `playScreen`, `style.css`
   `.progress`, `.par-pips`): a filled bar "Tier 1: 2/11 puzzles" and one
   dot per par step, filled as steps are spent. Before, progress was only a
   "puzzle 2 of 10" pill.
5. **FLIP mirror** (`ui.js` `playScreen`, `style.css` `.mirror`): on FLIP
   puzzles the word you are on is shown written backwards in ghost tiles
   ("↻ backwards: EVIL"), and the journey arrow becomes ↻. Before, the
   FLIP screen gave the player nothing to look at but the word itself.
6. **Golden path** (`game.js` `solvePuzzle`, `ui.js` `winScreen`, `style.css`
   `.golden-line`): the win screen names it — "★ Golden path — you found
   the shortest route!" when the player's chain equals the puzzle's
   solution, otherwise it prints the golden path and the player's step
   count. Gives every solve a second goal beyond "solved".
7. **Stuck nudge** (`game.js` `submit`): after the 2nd rejected word in a
   puzzle the feedback adds "Stuck? Press H for a hint." Before, a stuck
   player got only the rejection reason.
8. **Fit** (`style.css`, `ui.js`): the start screen was re-compacted
   (ladder tiles 26px, no "How to play" heading, tighter cards/buttons) so
   the cover still fits 1280×720 with the ladder added; the win screen was
   tightened the same way so the Next button is no longer clipped.

## Verification (this session, before submission)

- Puzzle verifier (BFS shortest path = par, every solution step follows its
  twist and is in the word list): **40/40 ok**.
- Node playtest (`/tmp/playtest.mjs`, window stubbed, no browser):
  **14/14 ok** — CAT→DOG golden solve, undo refunds 20, undo at start is a
  no-op, 2nd failure nudges the hint, hint fills CORD, FLIP LIVE→EVIL
  golden solve, new puzzles BOOK→FISH and MOON→STAR golden solves.
- Screenshots re-taken with `node shot.mjs` (real renders of the game's own
  code, 1280×720): 1-cover 121,854 B, 2-play 91,196 B, 3-flip 90,200 B,
  4-win 66,856 B — all under the 256 KiB cap; cover and win screens
  visually checked to fit fully (Play / Next buttons no longer clipped).
- `main.ts` hand-in run with `MAKEFUN_OUTPUT_DIR` (dossier.json written):
  see kit check below.
- Kit `check` (fresh kit, old round-1 bundle — the round-2 bundle is made
  by the top-level agent at submit time with `--muse-usage`, because this
  build ran in a subagent session): **14 passed / 0 failed / 5 skipped /
  5 at-submission** — same as round 1.
- `grade-local`: program/v1 has no local grade; the server grades every
  entry (kit note). `main.ts` runs in <10 s and writes dossier.json.

## Round-2 submit checklist (for the coordinator, at 10:46 +07 04/12)

1. Bundle transcripts from the top-level agent with `--muse-usage`
   (must include this subagent session `ada50137-755a-4d30-8648-e3799c9fe3c0`
   plus the round-1 sessions already in the kit's `transcripts.tar.gz` —
   the new bundle supersedes it).
2. `node cli/makefun.mjs check --kit <fresh-kit> --repo <this dir>
   --transcripts <new bundle>` — must stay 14 passed / 0 failed.
3. Submit with the new commit SHA (see `git log`, pushed to
   https://github.com/kami2k1/word-twist via the Contents API — this repo
   has no git remote configured), title "Ample Mosaic" or as instructed,
   `--keypair ~/workspace/makefun/makefun-keypair.json`.
4. No entry fee (this bounty charges none); never pay one.

## Blockers

None. The only open item is timing: the round-2 slot opens 10:46 +07 on
2026-12-04, and this entry must not be submitted before then.
