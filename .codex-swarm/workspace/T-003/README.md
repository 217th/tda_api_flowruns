# T-003: Add static API key authentication middleware

## Summary

- Added static API key auth middleware for `Authorization: Bearer <key>`.
- Wired middleware to `POST /v1/flow-runs/latest`.
- Added strict bearer token extraction utility.

## Goal

- Enforce protected access to the API method using the configured static key.

## Scope

- In scope: middleware implementation, route integration, unauthorized behavior.
- Out of scope: request validation, Firestore access, endpoint business logic.

## Risks

- If `API_KEY` is missing, endpoint now returns `500` until env is configured.
- Any clients not sending Bearer auth will receive `401`.

## Verify Steps

- `node --check src/middleware/auth.js`
- `node --check src/routes/v1.js`
- `node --check src/app.js`

## Rollback Plan

- Revert middleware file and route wiring commit for auth.
- Restore previous unauthenticated route behavior if needed.

## Changes Summary (auto)

<!-- BEGIN AUTO SUMMARY -->
- (no file changes)
<!-- END AUTO SUMMARY -->
