# BITBOUND — Trees, BST & AVL Expedition

Same five-world group quiz, now using all 30 MCQs from the supplied Trees, BST and AVL final examination. No programming tasks are required.

## Start

Extract the ZIP and double-click `START_GAME.bat` on Windows, or run `python launch_game.py` from the project folder. For a static host, deploy the contents of this folder. No build step or API key is needed. The existing bundled Python runtime, editor and worker remain available in the codebase but are not invoked by this question bank.

## Topic routes

| World | Shrines | Terminal |
|---|---|---|
| 1 — TREE FOUNDATIONS | Q1–Q4 | Q5, Q6, Q7 |
| 2 — TRAVERSALS & BST ORDER | Q8–Q11 | Q12, Q13 |
| 3 — BST OPERATIONS | Q14–Q17 | Q18, Q19 |
| 4 — AVL FOUNDATIONS & SINGLE ROTATIONS | Q20–Q23 | Q24, Q25 |
| 5 — AVL ROTATIONS & UPDATES | Q26–Q29 | Q30 |

All five guardians and all 30 questions are required. Four shrines per world; terminal slots retain their original counts of 3, 2, 2, 2, 1. Original question and option ordering is preserved. All diagram-dependent questions show the supplied tree diagrams; Q11 and Q19 include the Python snippets, and Q22 includes the balance-factor formula.

## Rules

Team name only (no fixed member count), race timer, 30 class points, first two wrong submissions free, then minus one per wrong submission. Combat, equipment, guardians and portal progression are unchanged. Refreshing resets the campaign.

## Setup visual

The original 1280×960, 200-frame Christmas GIF is used in setup and throughout gameplay, including while quiz overlays are open. No still-image or reduced-resolution substitution is used.

## Teacher materials

`source/Trees_BST_AVL_30_Item_Examination_final.pdf` contains the instructor answer key. The in-game instructor panel (Ctrl+Shift+9) also shows the key. This is a client-side classroom game, not a secure exam. Do not distribute the instructor source as a student handout.

## Tests

Run `node tests/smoke_test.cjs`, `node tests/core_test.cjs`, and `python tests/browser_ide_test.py` (Playwright and Chromium required). Retained Python runtime tests use `tests/legacy_coding_fixture.json` only, not the live quiz. See QA_RESULTS.md.

### Christmas edition
The Christmas artwork remains in all five worlds. Full visual quality is always enabled. After replacing an earlier hosted build, refresh once after the new worker activates; if old content persists, clear that site’s cached data (before starting a quiz).

## Winter combat update
Each world adds two snowmen (ranged snowballs) and two snow golems (five HP, telegraphed two-heart melee strikes) alongside the original mobs. Select Christmas Reindeer in setup and press R (or RIDE on touch) for 10 seconds of +60% running speed, followed by 20 seconds of active-play recovery. Ride ends on death or world transition. World 4 is Frost Werewolf; World 5 is Santa Claus. Boss HP, class points and quiz gates are unchanged.

### Three-song soundtrack (v2)
Playback starts after Begin Quiz and loops across all worlds and bosses. The soundtrack plays All I Want for Christmas Is You, Isn't She Lovely, then Last Christmas. The user-provided originals are retained in assets; the game plays a single locally rendered MP3 with 2.5-second equal-power crossfades, loudness matching and trimmed silent tails. The last track fades out and the opening fades in at the loop boundary; the mix is not tempo-matched or guaranteed sample-gapless across browsers. M toggles music, N toggles sound effects. Music pauses in hidden tabs and resumes at the same position; menus and questions reduce music gain. No streaming dependency. Obtain the necessary music rights before publishing this build publicly.

Track transition windows (seconds from soundtrack start): 235.3–237.8 and 431.1–433.6. Total decoded length: 692.4 seconds. Original assets are retained for editing; only the mixed soundtrack is played by the game. The full offline-cache button explicitly caches it for offline browser use.

## Full-quality performance edition

- Always uses the original 1280×720 game canvas, 60 FPS target, original animated GIF, full effects and original CSS presentation. Former Auto/Low/Eco settings are ignored, including stored preferences and URL parameters.
- Avoids drawing transparent terrain chunks, reuses the per-frame objective calculation, avoids redundant HUD writes and retains bounded fixed-step physics and off-screen decoration culling.
- Large audio and Python runtime files are loaded on demand rather than automatically downloaded into the initial service-worker cache. Use PREPARE FULL OFFLINE CACHE before class if a hosted offline copy is needed. The extracted local game already includes the assets.
- No guarantee of 60 FPS or zero lag on every device: original animated artwork and full effects remain demanding on very weak hardware. See PERFORMANCE_NOTES.md for verification and limitations.
