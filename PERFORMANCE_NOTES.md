# Full-quality performance revision

## Restored visual fidelity
The original GIF is byte-identical to the pre-performance soundtrack edition: 1280×960, 200 frames, 50 ms/frame, infinite loop. It is used by the title screen, setup preview and world backdrop, and is never replaced by the still artwork or optimized GIF. Those unused assets remain bundled. The full 1280×720 canvas, 60 FPS target, full particles, lighting, shadows and CSS effects remain enabled. Hardware hints, previous stored Eco preferences and quality URL overrides cannot downgrade rendering. The previous quality selectors were removed; the offline-preparation button remains.

## Work reduction without visual downgrading
- Skip fully transparent cached terrain surfaces; the cache recalculates transparency whenever a terrain chunk is painted or invalidated.
- Calculate the same objective once per draw rather than separately for the beacon and edge arrow.
- Avoid redundant HUD class, text and style mutations; preserve route-position precision and original 90 ms HUD interval.
- Retain existing terrain caching, spatial enemy indexing, off-screen decoration culling, pooled particles, bounded catch-up physics and deferred optional asset caching.
- Cache the original GIF under the new service-worker version; preserve audio range support and explicit offline preparation. The original questions, source data, GIF and soundtrack match the pre-performance edition byte-for-byte.

## Verification
8 full-quality browser checks, 35 quiz browser checks, 23 combat browser checks, 14 music browser checks, 4 mocked cached audio checks, 19 worker/client assertions, core and smoke checks, and mocked offline preparation passed. GIF animation was verified by comparing screenshots of the original image during gameplay and paused quiz states; full quality remained enabled under 4× CPU throttling and low-memory/CPU hints. The browser tests use inline assets and test-only hooks because HTTP loopback navigation is blocked. The service worker was tested with mocks, not live deployment. No full-device benchmark, real GPU benchmark, end-to-end manual campaign or physical weak-device test was performed. No universal lag-free guarantee or quantified FPS gain is claimed. The previous reduced-quality benchmark is historical and not applicable to this revision.
