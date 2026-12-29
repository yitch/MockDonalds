# Crew Shift

## Where to change the game

| Area | Source | Responsibility |
| --- | --- | --- |
| Simulation | `game/simulation/` | Floor, movement, tools, hygiene, shifts, returning diners and relief workers |
| Jobs | `game/jobs/` | Assignment, queues, recipes, timing, stock puzzles, orders and progression |
| Shared rules | `game/engine.js` | Stable E and Q interfaces for both browsers and the server |
| Screen | `game/screen.html`, `game/styles/` | Shared layout with explicit solo and crew sections |
| Gameplay UI | `game/view.js`, `game/client/` | Startup order, inputs, art, station controls and mode-specific sessions |
| Ordering | `game/order.html`, `game/client/diner.js` | Customer menu and receipt |
| Multiplayer | `game/api.js`, `game/server/`, `game/room.js` | Admission, commands, quotas, ticks, persistence and per-seat views |
| Delivery | `worker/index.ts`, `scripts/source.mjs` | Exact routes, security headers, browser bundles, standalone game and source download |
| Verification | `game/tests/`, `game/marker.test.mjs` | SQLite fixtures, browser control tests, Worker and security checks |

## State and ownership

Keep game rules independent of the DOM and network. The browser shares one runtime across its feature modules. Modules expose binding functions so the entry point can connect the UI in a predictable order. A solo action changes its local simulation. A crew action enters a short queue and waits for a server response. Never use local XP, room storage or the optional on-device planner as a source of multiplayer authority.

The server attaches one player's hands, tray and active ticket to the simulation for an action. It saves that player's changes and detaches them before writing the room. A room revision protects the whole transition. Retries reload state and recheck permissions. Add a new multiplayer command to the exact input schema, then implement the rule in the server or shared engine. Test the allowed action, a denied case and competing actions.

## Releases

Change the version in `game/version.js`. Run `npm test` with Node 24. The build generates hosted assets in `game/generated/` and a standalone HTML file from the same browser entry point. Edit the original modules. Rebuild the standalone copy for GitHub Pages from the repository's crew directory with `npm run pages`, then run `npm run verify` there.

Before a release, test private room creation, joining from another tab, submitting a customer order, refreshing the receipt, closing the link and moving in solo play. Match the release version in the lobby and on the floor. The SQLite tests exercise the game against the migration in this repository. They cannot reproduce all distributed Worker or database behaviour.

## Shift management

A completed job or cart assist earns one XP. The existing Sergeant threshold (18 XP) makes a promotion letter available. A player may decline, return via the menu or give up the desk. Managers can still work on the floor. There is one desk per restaurant. In solo, profile XP stays in local browser storage. Co-op progress belongs to a seat in that temporary room.

- `game/jobs/management.js` owns eligibility, the schedule, the demand model and dispatch. Each relief worker gets a break. Each covered period adds up to three energy to active crew.
- The brief freezes three simulated sales days, the event and counts of open tickets and the next three waiting customers. Forecast demand is the higher of bookings and adjusted mean sales. Dispatch rechecks shelf capacity, invalidates changed restock puzzles and writes the score into the manager's shift memo.
- `game/client/manager.js` keeps unfinished selections local. `game/client/office-art.js` and `game/styles/manager.css` provide the illustrations and layout.
- One delivery is allowed per three completed crew jobs or new shift. The plan survives a change of manager. Preview practice uses sample stock and preserves the previous real report.

Run `npm test` for both normal gameplay and the configured release mode. The management suite also checks that disabling the preview revokes the shortcut in rooms that already exist.
