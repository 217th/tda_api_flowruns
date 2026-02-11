# Component Docs Readiness Checklist

## Critical
- [x] Component purpose and responsibility boundaries are explicit.
- [x] Integration points and runtime dependencies are listed.
- [x] Core domain entities are described (`FlowRun`, step map, combinations request).
- [x] Main behavioral scenarios are defined (happy path, partial, auth failure, validation failure).
- [x] External interfaces are documented (HTTP, Firestore queries, environment variables).
- [x] Formal request/response/error contracts are documented.
- [x] Idempotency and retry behavior are specified.
- [x] Security baseline is specified (static key auth, secret handling rules).
- [x] Minimal logging contract is specified (backend, format, required fields, key events).
- [x] Epic-level increments are defined in `plan_wbs.md`.

## Needed
- [x] Error code dictionary is complete enough for MVP.
- [x] Deployment and environment differences are documented.
- [x] Firestore index requirements are documented.
- [x] Smoke verification steps are documented.
- [ ] Rollback runbook is expanded with command-level detail.
- [ ] Non-functional targets (latency and read-budget SLOs) are finalized.

## Desirable
- [ ] Extended test vectors with larger dataset and edge distributions.
- [ ] Dashboard and alert definitions for production operations.
- [ ] Formal mapping table from spec blocks to implementation tickets.

## Notes
- This checklist is updated by evidence, not intention.
- Open decisions are tracked in `questions/open_questions.md`.

