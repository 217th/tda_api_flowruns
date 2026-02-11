# T-009: Deploy API to Cloud Functions gen2 and run smoke checks

## Summary

- Deployed `<FUNCTION_NAME>` to Cloud Functions gen2 (`<GCP_REGION>`) in project `<GCP_PROJECT_ID>`.
- Created/verified required Firestore composite index for `scope.symbol ASC + __name__ DESC` in `<FIRESTORE_DATABASE_ID>`.
- Ran smoke checks against deployed endpoint: unauthorized request returns `401`, authorized request returns `200`.
- Verified request lifecycle logging via `request_finished` event in Cloud Logging.

## Goal

- Complete real cloud deployment and prove the endpoint is reachable and functional with auth and Firestore query path.

## Scope

- In scope: deploy command execution, index readiness, smoke HTTP checks, log verification evidence.
- Out of scope: production traffic rollout policy and long-term secret rotation workflow.

## Risks

- API key was set as plain env var for this deployment session; move to Secret Manager before production hardening.
- Smoke success returned partial data for sample combination (`partial=true`), which is expected with current dataset/scan limits.

## Verify Steps

- `gcloud functions deploy <FUNCTION_NAME> --gen2 --runtime=nodejs22 --region=<GCP_REGION> --project=<GCP_PROJECT_ID> ...`
- `gcloud firestore indexes composite list --project=<GCP_PROJECT_ID> --database=<FIRESTORE_DATABASE_ID> --filter=COLLECTION_GROUP:flow_runs`
- `curl -X POST https://<GCP_REGION>-<GCP_PROJECT_ID>.cloudfunctions.net/<FUNCTION_NAME>/v1/flow-runs/latest` with invalid key (`401`)
- `curl -X POST https://<GCP_REGION>-<GCP_PROJECT_ID>.cloudfunctions.net/<FUNCTION_NAME>/v1/flow-runs/latest` with valid key (`200`)
- `gcloud logging read ... jsonPayload.event=\"request_finished\"`

## Rollback Plan

- Redeploy previous known-good revision/config via `gcloud functions deploy` with prior commit artifact and env set.
- Rotate `API_KEY` immediately if rollback is caused by key exposure concerns.

## Changes Summary (auto)

<!-- BEGIN AUTO SUMMARY -->
- (no file changes)
<!-- END AUTO SUMMARY -->
