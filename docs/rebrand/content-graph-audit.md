# Content Graph Audit — C00

Generated 2026-11-08T19:43:20.343Z. Read-only; no content changed.

## Summary

| Metric | Value |
| --- | ---: |
| Total forms | **113** |
| Eggs | 6 |
| Reachable from eggs | 113 |
| Unreachable forms | 0 |
| Dangling evolution targets | 0 |
| Orphan forms | 0 |
| Evolution cycles | 0 |
| Combat elements | 7 |

## Stage distribution

| Stage | Current | Target | Gap |
| --- | ---: | ---: | ---: |
| Egg | 6 | 12 | 6 |
| Baby I | 6 | 12 | 6 |
| In-Training | 19 | 42 | 23 |
| Rookie | 31 | 70 | 39 |
| Champion | 28 | 62 | 34 |
| Ascendant (Mega) | 23 | 42 | 19 |

## Element distribution

| Element | Forms |
| --- | ---: |
| WATER | 19 |
| FIRE | 18 |
| EARTH | 18 |
| CYBER | 18 |
| VOID | 15 |
| ASTRAL | 15 |
| POISON | 10 |

## DRAGON handling

DRAGON is a secondary label on **3** forms and is absent from the combat element table. It has no multiplier in `getTypeAdvantage`.

| id | name | element | secondary |
| --- | --- | --- | --- |
| `ignisrex` | Ignis-Rex | FIRE | DRAGON |
| `tideleviathan` | Tide-Leviathan | WATER | DRAGON |
| `mechagora` | Mecha-Gora | CYBER | DRAGON |

## Findings

No graph problems found: every form is reachable, every target exists, and there are no cycles or orphans.

## Notes

- Current roster is preserved at 113; the 240-form target is a separate, gated expansion.
- Every form resolves to the procedural sprite engine, so there are no missing bitmap assets.
- Dragon lineage promotion is behavior-preserving; adding it to the type table is not.
