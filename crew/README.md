# Crew Shift

The solo game runs from the repository's index.html. Crew Shift needs a Worker and a D1 database. It uses server-owned game state, private one-use invitations and expiring sessions. Keep the two modes on separate origins.

- Run `node game/test.mjs` and `node game/marker.test.mjs` from this directory with Node 24.
- In a Sites Vinext Worker starter, copy the game, worker, scripts and database sources into the starter. Bind D1 as DB and apply the SQL in drizzle to a new database once. Existing deployments retain their migrations.
- Run `node scripts/source.mjs` to produce the source download before bundling. The Vite build handles the raw text imports in worker/index.ts.
- Serve over HTTPS. The browser and API must share an origin. Link the solo lobby buttons to the deployed Worker origin when hosting a fork.

Generated archives, credentials, room data and deployment-specific project identities are excluded.
