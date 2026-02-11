# T-006: Implement structured logging and error mapping

## Summary

- Added structured JSON logger with severity filtering and required operational fields.
- Added request context middleware that assigns request IDs and logs ingress.
- Implemented centralized HTTP error normalization, including Firestore transient to `503 FIRESTORE_UNAVAILABLE`.
- Added query lifecycle event hooks from Firestore scan engine and validation/auth failure events.

## Goal

- Make request execution observable and ensure deterministic HTTP error mapping across auth, validation, Firestore, and unexpected failures.

## Scope

- In scope: logging utility, request context, handler/auth instrumentation, error normalization middleware.
- Out of scope: dashboards/alerts and full observability infrastructure in cloud console.

## Risks

- Log volume may be high at `DEBUG` level in larger scans.
- Firestore error-code normalization may need refinement after real traffic signals.

## Verify Steps

- `node --check src/logging/logger.js`
- `node --check src/errors/httpError.js`
- `node --check src/middleware/requestContext.js`
- `node --check src/handlers/latestFlowRuns.js`
- `python3 .codex-swarm/agentctl.py task lint`

## Rollback Plan

- Revert logging/error middleware changes and restore prior generic error handling path.
- Keep endpoint behavior functional without structured telemetry if rollback is needed.

## Changes Summary (auto)

<!-- BEGIN AUTO SUMMARY -->
- (no file changes)
<!-- END AUTO SUMMARY -->
