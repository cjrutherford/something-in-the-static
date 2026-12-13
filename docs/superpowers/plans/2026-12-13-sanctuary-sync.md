# Sanctuary sync implementation plan

The approved design is in ../specs/2026-12-13-sanctuary-sync-design.md.

1. Extend OT authentication and the gateway with a distinct public client, restricted callbacks and audience checks. Prove client separation with the OAuth service and CORS specs.
2. Implement the OT sanctuary-sync Nest application, typed transport, migration, service registration and runtime composition. Run a disposable PostgreSQL migration, test per-owner isolation and race two updates at the same revision.
3. Build snapshot and reconciliation modules under src/sync. Exercise save round trips, failure rollback, two divergent clients, manual choice and recovery with Node tests. Use local storage as the offline source of play.
4. Add browser sign-in, Android and Electron return handlers, protected token storage, and a reusable in-game account panel. Check that the game can start offline, credentials stay outside snapshots and unexpected redirects are ignored.
5. Run focused game, native and OT tests, a composed sync check, the OT build and independent verification. Document setup, remaining deployment needs and limitations.
