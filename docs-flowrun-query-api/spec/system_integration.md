# System Integration

## Upstream callers
- Internal clients that need latest FlowRun documents by `(symbol, timeframe)`.
- Calls are synchronous HTTP.

## Downstream dependencies
- Firestore Native database:
  - Project: `<GCP_PROJECT_ID>`
  - Database ID: `<FIRESTORE_DATABASE_ID>`
  - Collection: `flow_runs`
- Cloud Logging (via stdout JSON logs).

## Firestore query pattern
- Equality filter: `scope.symbol == <symbol>`
- Ordering: document ID (`__name__`) descending
- Pagination: bounded by request and env-configurable limits
- Timeframe filtering: performed in application logic by reading `OHLCV_EXPORT` step from document payload

## Required indexes
### Primary query index
```bash
gcloud firestore indexes composite create \
  --project=<GCP_PROJECT_ID> \
  --database=<FIRESTORE_DATABASE_ID> \
  --collection-group=flow_runs \
  --query-scope=collection \
  --field-config=field-path=scope.symbol,order=ascending \
  --field-config=field-path=__name__,order=descending
```

### Optional debug index
```bash
gcloud firestore indexes composite create \
  --project=<GCP_PROJECT_ID> \
  --database=<FIRESTORE_DATABASE_ID> \
  --collection-group=flow_runs \
  --query-scope=collection \
  --field-config=field-path=__name__,order=descending
```

## Security boundaries
- API key auth is the only access control for MVP.
- Firestore access is granted through function runtime IAM service account.
- Secrets are never logged.
