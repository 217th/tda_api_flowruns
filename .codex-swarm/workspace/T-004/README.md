# T-004: Implement Firestore symbol-timeframe fetch engine

## Summary

- Added Firestore retrieval engine service for `(symbol, timeframe)` combinations.
- Implemented descending `documentId` scan by `scope.symbol` with pagination and scan limits.
- Implemented timeframe extraction from `OHLCV_EXPORT` and per-combination bucketing.

## Goal

- Provide reusable query logic that returns up to `N` latest docs per requested combination within bounded reads.

## Scope

- In scope: timeframe extraction, document mapping, grouped scanning by symbol, per-combo meta.
- Out of scope: HTTP request validation and response/error transport layer.

## Risks

- Query depends on required Firestore composite index availability.
- Timeframe extraction assumes `OHLCV_EXPORT` step presence and consistent data shape.

## Verify Steps

- `node --check src/services/flowRunQueryService.js`
- `python3 .codex-swarm/agentctl.py task lint`

## Rollback Plan

- Revert service file and dependency update in `package.json`.
- Fall back to simpler endpoint logic without reusable query engine.

## Changes Summary (auto)

<!-- BEGIN AUTO SUMMARY -->
- (no file changes)
<!-- END AUTO SUMMARY -->
