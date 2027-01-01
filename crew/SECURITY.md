# Crew Shift security

## Access

Anyone with the game URL can create a room. Treat each invitation as a private key to its role. A staff link admits one person. A customer link admits multiple diners and stays valid until the host closes it or the room ends. Replacing a staff link invalidates the unused link. To remove everybody immediately, close the restaurant.

Rooms expire after an hour. Expiry blocks access at read time. Database rows are cleaned up on subsequent room creation, so physical deletion can happen later. An idle seat releases its work after 45 seconds and can be replaced by the host. An expired room or replaced seat cannot be restored with an old token.

## Data and controls

- Browser tabs hold active room credentials in session storage. A customer should keep the same tab open to track a receipt. Closing a tab can lose access. A copied link, compromised device, extension or script running on the same origin can still expose access. Use a dedicated HTTPS origin.
- Customer and staff links carry secrets in fragments. The browser removes the fragment on load. API calls use same-origin JSON POSTs with explicit role checks. The server stores credential digests. Older room state is upgraded on the next successful write. Avoid logging bodies, session headers, links or database dumps.
- Other staff can see a display name, sprite, rank, held items, reactions, tasks and points. Customers can retrieve their own ticket using their customer identifier and the counter link. Use a nickname. Do not share personal details.
- The Worker checks command shapes, lengths, turn order, room revisions, task ownership and game rules. Per-instance bursts supplement persistent creation, invitation redemption and order quotas. A deployment should use its trusted edge-provided client address and rate limiting. A shared network can hit a quota together.
- The browser loads bundled first-party scripts. Hosted solo play has no allowed network connection for scripts. The downloadable build authorizes its script by content hash. Inline styling remains enabled for game controls. Keep user and model text in text nodes.
- The public source view includes code and schema. Never put credentials in game source. Keep deployment configuration, operational data and credentials out of the repository.

## Reporting

Report concerns privately to the maintainer with the release number, affected role and expected behaviour. Remove links, room IDs, player details and session credentials. Use local test rooms for verification. Never test against other players. These regression checks do not certify the service against every attack or provide a distributed load test.

## Manager preview and release

The manager playtest is public while `MANAGER_PLAYTEST` is enabled in `game/version.js`. Add `?playtest=manager` to solo or the lobby. Anyone can create a fresh test room. Only the creating host gets the trial role there. A guest still earns their own promotion. The role grants gameplay actions only. Room admission, invitations and customer access remain separate.

For general release, set the flag to `false`, bump `VERSION`, regenerate Pages, run verification and redeploy the Worker and solo build together. Ordinary play continues to use earned XP. The server checks eligibility, ownership, round ID, case limits and cooldown independently of the UI. Offline copies run entirely on the player's device and cannot grant multiplayer XP or staff permissions. Already downloaded copies cannot be remotely revoked.

## Station access and crew support

The server checks the current office owner, the current occupant identifier and a fixed set of stations. A reassigned worker receives filtered jobs and tickets. The server also checks direct actions and queued jobs. The current client can infer its own allowed station. The quiet handoff is a gameplay choice and provides no secrecy guarantee against inspection of the client. Returning the keys clears restrictions.

Guest incidents use preset fictional situations. They never quote or identify online customers. A worker may escalate only their current incident. The manager receives the case after escalation. There is no player-authored complaint text. A consumed, expired or replaced case cannot pay out again.

## Customer play

Customer links open a separate client. Waiting activities use built-in artwork, emoji and animation. They do not connect to a video service, share scores or collect payment details. The server accepts only a bounded meal choice and an optional integer table number from 1 to 4. It derives the destination, handoff and arrival for the receipt from stored tickets and server time. A customer link grants no crew or desk permissions. The delivery label is independent of the temporary seat on the floor.

### Guest movement

A visit requires a current customer link and uses one fixed action per request. The server owns coordinates, seats, mess creation and deadlines. A guest receives anonymous visible sprites, table cleanliness and spill locations. Staff session data and customer receipt keys stay private. Movement uses the room revision check. Presence expires after 20 seconds without a visit update and resets when the host rotates the customer link. A room supports up to 128 active guest entries, with one player seat per table. The eight-second mess cooldown applies to a guest session. The server also bounds the number of additional puddles at six. These are gameplay limits, not a guarantee against coordinated disruption.
