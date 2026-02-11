# T-010: Add API usage README for flowrun-query-api

## Summary

- Added root `README.md` with practical API usage for `flowrun-query-api`.
- Documented auth model, endpoint contract, request/response examples, error codes, and smoke cURL examples.
- Linked to detailed deploy runbook under `docs-flowrun-query-api/spec/deploy_and_envs.md`.
- Replaced concrete infrastructure identifiers in public docs with placeholders (`<GCP_PROJECT_ID>`, `<FIRESTORE_DATABASE_ID>`, `<FUNCTION_BASE_URL>`, service account placeholders).
- Sanitized deployment/verification documentation artifacts under `.codex-swarm/workspace/` to avoid publishing real environment references.
- Removed hardcoded project/database defaults from `src/config.js`; runtime now depends on env-driven project/database values.

## Goal

- Provide a concise user-facing usage guide so clients can call the API without reading internal specs.

## Scope

- In scope: API usage instructions and examples.
- In scope: documentation sanitization for public repository exposure.
- Out of scope: deployment execution and implementation code changes.

## Risks

- README examples depend on current endpoint URL and may need update if function name/region changes.
- API key handling in docs assumes secure secret management by operators.
- Code defaults may still contain environment-specific values in non-doc files and should be reviewed separately if full repo sanitization is required.

## Verify Steps

- `test -f README.md`
- `rg -n \"flowrun-query-api|/v1/flow-runs/latest|Authorization: Bearer\" README.md`
- `rg -uu -n \"<GCP_PROJECT_ID>|<FIRESTORE_DATABASE_ID>|<FUNCTION_BASE_URL>\" README.md docs-flowrun-query-api .codex-swarm/workspace --glob \"**/*.md\" --glob \"**/*.log\" --glob \"**/*.txt\"`
- `rg -n \"<GCP_PROJECT_ID>|<FIRESTORE_DATABASE_ID>\" src/config.js` should return no matches
- `python3 .codex-swarm/agentctl.py task lint`

## Rollback Plan

- Revert `README.md` and task artifact changes if documentation structure needs redesign.
- Keep API implementation untouched.

## Changes Summary (auto)

<!-- BEGIN AUTO SUMMARY -->
- (no file changes)
<!-- END AUTO SUMMARY -->
