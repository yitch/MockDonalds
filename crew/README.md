# Crew Shift

[Play online](https://mockdonalds-crew-yitch.cream-bean-3690.chatgpt.site/) · [Solo](https://mockdonalds-crew-yitch.cream-bean-3690.chatgpt.site/solo) · [Architecture](ARCHITECTURE.md) · [Security and privacy](SECURITY.md)

Use Node 24. From this directory, run the following for a clean local build and test.

```sh
npm ci
npm run verify
```

The repository root contains the generated solo game. Open it directly for offline play. Change the modules here, then run `npm run pages` and `npm run verify` before committing both source and output. Use `npm test` to run the tests while editing without checking the published copy.

Live multiplayer needs a Worker and a D1 database. In a Sites Vinext Worker starter, copy the game, worker, migration and database sources plus the two scripts. Preserve the starter dependencies and add the pinned esbuild development dependency. Bind D1 as DB. Apply the migration once for a fresh database. Run `node scripts/source.mjs` before the starter build. The Worker uses Vite raw text imports. Host the API and the browser on one dedicated HTTPS origin. Update the solo lobby links when deploying a fork.

The portable checkout omits deployment identities, saved rooms and service credentials.
