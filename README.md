# Nischay Jain — Personal Portfolio

Personal portfolio for **Nischay Jain** (B.Tech CS, Newton School of Technology • Codeforces: `insaneNischay`).

## How stats auto-update

Codeforces statistics are kept in sync automatically through a two-layer setup without manual edits:

1. **Instant bundled snapshot (`stats.js` & `data/stats.json`)**:
   - The page renders immediately from the bundled snapshot in `stats.js` so there is no flash of empty values.
   - A daily GitHub Actions workflow (`.github/workflows/update-stats.yml`, running at `02:00 UTC` and on manual dispatch) executes `node scripts/write-stats.mjs` to recompute `data/stats.json` from the Codeforces public API (`user.info`, `user.rating`, `user.status`) and commits any changes back to `main`, triggering a fresh Vercel deployment.

2. **Live cached endpoint (`/api/cf-stats`)**:
   - In the background on page load, the frontend fetches `./data/stats.json` and `/api/cf-stats` (`api/cf-stats.js`).
   - `/api/cf-stats` calls `computeStats('insaneNischay')` from `scripts/compute-stats.mjs` and responds with `Cache-Control: s-maxage=3600, stale-while-revalidate=86400`, hitting the Codeforces API at most once per hour.
   - If the returned `updatedAt` timestamp is newer than the bundled snapshot, the UI updates all counters, the problem grid, topic bars, DSA progress block, Guided Tour Chapter 02, and the freshness label in place.
   - If `/api/cf-stats` fails or returns `503`, the frontend silently keeps the bundled values.
