# Phase 3 — P2P Prong Hardening

## Changes

- `src/p2p_protocol.js` — versioned envelopes (`v: 1`), message-ID, timestamp,
  allowlisted types, 4 KB payload cap, UTF-8 byte measurement, short-code
  validation and a deterministic token-bucket rate limiter.
- `src/link.js` — sends wrapped messages, validates/rate-limits incoming data,
  accepts legacy raw payloads from older peers, and exposes
  `setApprovalHandler()` for connection approval. PeerJS is resolved in a
  Node-safe way so protocol tests can import the module without a browser.
- `src/main.js` — installs an in-game `INCOMING PRONG LINK` confirmation card.
  Escape/Decline closes the pending connection; Link accepts it.

## Protocol rules

| Rule | Value |
| --- | --- |
| Protocol version | `1` |
| Allowed types | `battle_challenge`, `battle_accept`, `battle_decline`, `ping`, `pong` |
| Max payload | `4096` UTF-8 bytes |
| Rate limit | `12` messages/second token bucket |
| Link code | strict `DIGI-` + 6 digits |

## Verification

- `node --test tests/p2p.test.js` — 19 tests.
- Full suite — 60 tests passing after integration.
- Live two-browser test: page B connected to page A’s `DIGI-XXXXXX` code; page A
  displayed the approval card, focused `LINK`, and showed the origin code.
  Screenshot: `p3_p2p_approval.png` (session artifact).
- Visual evidence: `docs/phase3-icon-report.md` covers the new PWA artwork.

## Remaining risks

- PeerJS still uses the public broker; there is no account-level identity or
  end-to-end secret beyond the short code and approval prompt.
- Approval is per-connection; there is no persistent allowlist/blocklist.
- Rate limiting is per-session and in-memory.
- A malicious peer can still send semantically valid-but-absurd battle stats;
  `main.js` clamps names/species and numeric fields, but combat balance is not
  adversarially validated.
