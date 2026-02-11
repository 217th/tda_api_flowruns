# T-008: Document deployment, indexes, and verification

## Summary

- Expanded deployment runbook with concrete Cloud Functions gen2 commands, secrets/env setup, IAM guidance, index checks, smoke tests, and rollback notes.
- Added verification artifact file with local checks and explicit post-deploy manual checklist.

## Goal

- Provide production-oriented operational instructions to deploy and verify the API safely.

## Scope

- In scope: deployment commands, Firestore index setup, smoke verification procedure, rollback guidance.
- Out of scope: executing real deploy from this environment.

## Risks

- Cloud-specific checks (indexes, IAM, function URL) still require execution in target project.
- Secret wiring may vary by organization policy and naming conventions.

## Verify Steps

- `python3 .codex-swarm/agentctl.py task lint`
- `test -f docs-flowrun-query-api/spec/deploy_and_envs.md`
- `test -f .codex-swarm/workspace/T-008/verify.log`

## Rollback Plan

- Revert deployment docs updates and verification artifact if runbook direction changes.
- Keep code behavior unchanged; this task modifies operational documentation only.

## Changes Summary (auto)

<!-- BEGIN AUTO SUMMARY -->
- (no file changes)
<!-- END AUTO SUMMARY -->
