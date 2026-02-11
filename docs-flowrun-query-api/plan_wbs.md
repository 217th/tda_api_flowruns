# Plan WBS

## Epic 1: API Contract and Docs Readiness
- What changes: formalize request/response, errors, logging, deploy/env contracts.
- Why it matters: implementation can proceed without unresolved interface decisions.
- Acceptance: `spec/*.md`, checklist, and open questions are present and consistent.

## Epic 2: HTTP Service Baseline (Node.js + Express)
- What changes: create Cloud Functions gen2 HTTP service with routing and config.
- Why it matters: establishes runtime entrypoint and API versioning baseline.
- Acceptance: service boots locally and exposes `/v1/flow-runs/latest`.

## Epic 3: Secure Access
- What changes: enforce static API key authentication via `Authorization: Bearer`.
- Why it matters: prevents unauthorized read access to Firestore documents.
- Acceptance: valid key succeeds; missing/invalid key returns `401`.

## Epic 4: Firestore Retrieval Engine
- What changes: implement symbol-based scanning, descending `docId` traversal, timeframe extraction from `OHLCV_EXPORT`.
- Why it matters: delivers "last 3 docs per symbol+timeframe" without schema migration.
- Acceptance: for each requested combination, API returns up to 3 matching docs with bounded scan behavior.

## Epic 5: Endpoint Validation and Response Mapping
- What changes: input schema validation, batch processing, `partial` metadata, response shaping.
- Why it matters: stable and predictable client contract.
- Acceptance: invalid requests fail with `400/413`; valid request returns contract-compliant payload.

## Epic 6: Observability and Error Handling
- What changes: structured JSON logs and deterministic HTTP/domain error mapping.
- Why it matters: production diagnostics and safe operations.
- Acceptance: key lifecycle events are logged with required fields; errors mapped per spec.

## Epic 7: Tests
- What changes: automated coverage for auth, validation, extraction, bounded scanning, partial results.
- Why it matters: protects contract and logic from regressions.
- Acceptance: test suite passes with critical scenarios covered.

## Epic 8: Deploy and Verify
- What changes: deployment runbook and required Firestore indexes.
- Why it matters: reproducible release to Cloud Functions gen2.
- Acceptance: runbook includes deploy command, index commands, and smoke checks.

