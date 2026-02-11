# Open Questions

## Q-001: Should `limitPerCombo` be configurable or fixed at `3`?
- Status: Open
- Context: MVP requirement says "3 latest per combination".
- Blocker impact: Low
- Proposed default: accept only `3` in MVP for simpler guarantees.

## Q-002: How strict should timeframe matching be?
- Status: Open
- Context: timeframe is extracted from `OHLCV_EXPORT` (`step.timeframe` or `step.inputs.timeframe`).
- Blocker impact: Medium
- Proposed default: case-sensitive exact match after `trim`.

## Q-003: Read budget limits per symbol
- Status: Open
- Context: current defaults (`pageSize=50`, `maxDocsScannedPerSymbol=500`) are pragmatic but not tied to SLO/cost limits.
- Blocker impact: Medium
- Proposed default: keep defaults and expose as env vars.

## Q-004: Should response include `stepType` only or also `timeframe` per step?
- Status: Open
- Context: user asked for step names and statuses; `stepType` helps diagnostics.
- Blocker impact: Low
- Proposed default: include `stepId`, `stepType`, `status`; include step timeframe only when present.

