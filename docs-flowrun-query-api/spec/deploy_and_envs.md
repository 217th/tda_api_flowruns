# Deploy and Environments

## Target runtime
- Product: Google Cloud Functions gen2 (HTTP)
- Region: `<GCP_REGION>`
- Runtime: Node.js
- Function name (MVP): `<FUNCTION_NAME>`

## Required environment variables
- `API_KEY`: static bearer key used for request authentication
- `FIRESTORE_PROJECT_ID`: default `<GCP_PROJECT_ID>`
- `FIRESTORE_DATABASE_ID`: default `<FIRESTORE_DATABASE_ID>`
- `FIRESTORE_COLLECTION`: default `flow_runs`
- `MAX_COMBINATIONS`: default `50`
- `DEFAULT_PAGE_SIZE`: default `50`
- `DEFAULT_MAX_SCAN_PER_SYMBOL`: default `500`
- `LOG_LEVEL`: default `INFO`

## Deploy command template
```bash
gcloud functions deploy <FUNCTION_NAME> \
  --gen2 \
  --runtime=nodejs22 \
  --region=<GCP_REGION> \
  --source=. \
  --entry-point=app \
  --trigger-http \
  --allow-unauthenticated \
  --run-service-account=<RUNTIME_SERVICE_ACCOUNT_EMAIL> \
  --build-service-account=projects/<GCP_PROJECT_ID>/serviceAccounts/<BUILD_SERVICE_ACCOUNT_EMAIL> \
  --set-env-vars=FIRESTORE_PROJECT_ID=<GCP_PROJECT_ID>,FIRESTORE_DATABASE_ID=<FIRESTORE_DATABASE_ID>,FIRESTORE_COLLECTION=flow_runs,MAX_COMBINATIONS=50,DEFAULT_LIMIT_PER_COMBO=3,DEFAULT_PAGE_SIZE=50,DEFAULT_MAX_SCAN_PER_SYMBOL=500,LOG_LEVEL=INFO \
  --set-secrets=API_KEY=<API_KEY_SECRET_NAME>:latest
```

## IAM and permissions
- Runtime service account must have Firestore read permissions in `<GCP_PROJECT_ID>`.
- Recommended role: `roles/datastore.user` (or narrower custom role with read access).
- If default compute service account is absent in this project, set both `--run-service-account` and `--build-service-account` explicitly in deploy command.
- Example binding command:
```bash
gcloud projects add-iam-policy-binding <GCP_PROJECT_ID> \
  --member="serviceAccount:<RUNTIME_SERVICE_ACCOUNT_EMAIL>" \
  --role="roles/datastore.user"
```

## Firestore index setup
Run index creation before smoke testing query behavior:
```bash
gcloud firestore indexes composite create \
  --project=<GCP_PROJECT_ID> \
  --database=<FIRESTORE_DATABASE_ID> \
  --collection-group=flow_runs \
  --query-scope=collection \
  --field-config=field-path=scope.symbol,order=ascending \
  --field-config=field-path=__name__,order=descending
```

Track index readiness:
```bash
gcloud firestore indexes composite list \
  --project=<GCP_PROJECT_ID> \
  --database=<FIRESTORE_DATABASE_ID> \
  --filter=COLLECTION_GROUP:flow_runs
```

## Environment differences
- `dev`: smaller `DEFAULT_MAX_SCAN_PER_SYMBOL` for cost control.
- `staging`: production-like limits and IAM bindings.
- `prod`: strict secret management for `API_KEY`, full logging, monitored error budgets.

## Smoke checks
1. Get URL:
```bash
FUNCTION_URL="$(gcloud functions describe <FUNCTION_NAME> --gen2 --region=<GCP_REGION> --project=<GCP_PROJECT_ID> --format='value(serviceConfig.uri)')"
```
2. Invalid key returns `401`:
```bash
curl -i -X POST "${FUNCTION_URL}/v1/flow-runs/latest" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid" \
  -d '{"combinations":[{"symbol":"BTCUSDT","timeframe":"1m"}]}'
```
3. Valid key returns `200`:
```bash
curl -i -X POST "${FUNCTION_URL}/v1/flow-runs/latest" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${API_KEY_VALUE}" \
  -d '{"combinations":[{"symbol":"BTCUSDT","timeframe":"1m"}],"limitPerCombo":3}'
```
4. Confirm response contains `results[].docs[].docId` and `results[].docs[].steps[].status`.
5. Confirm logs for events `http_request_received`, `query_started`, `request_finished`:
```bash
gcloud functions logs read <FUNCTION_NAME> \
  --gen2 \
  --region=<GCP_REGION> \
  --project=<GCP_PROJECT_ID> \
  --limit=100
```

## Verification artifact
- Save smoke outputs and key command outputs to `.codex-swarm/workspace/T-008/verify.log`.
- Include:
  - index list output
  - successful and unauthorized curl responses (headers + status)
  - log-read excerpt with `request_finished`

## Rollback
1. Redeploy previous known-good commit/artifact with the same `gcloud functions deploy` command.
2. Restore previous env values/secrets (`API_KEY`, scan limits) used by that revision.
3. Keep index definitions; rollback focuses on function code and runtime configuration.
