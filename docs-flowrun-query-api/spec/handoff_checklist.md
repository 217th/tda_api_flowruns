# Handoff Checklist

- [ ] Request and response contracts are implemented exactly as documented.
- [ ] Authentication middleware enforces `Authorization: Bearer`.
- [ ] Firestore query logic uses `scope.symbol` + `__name__ desc`.
- [ ] Timeframe extraction uses `OHLCV_EXPORT` fallback logic.
- [ ] Bounded scan behavior and `meta.partial` are implemented.
- [ ] Structured logging events are emitted per observability contract.
- [ ] Tests cover auth, validation, extraction, and partial behavior.
- [ ] Deployment runbook and index commands are validated.

