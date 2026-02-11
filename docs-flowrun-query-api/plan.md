# FlowRun Query REST API (Firestore) — plan

## Summary

Build a REST API deployed as **Cloud Functions gen2 (HTTP)** on **Node.js + Express** that authenticates via a static key (`Authorization: Bearer …`) and reads from Firestore:

- Project: `<GCP_PROJECT_ID>`
- Database: `<FIRESTORE_DATABASE_ID>` (non-default)
- Collection: `flow_runs`

First method (MVP): for a batch of combinations **(symbol, timeframe)** return **3 latest documents per combination** where “latest” is defined by Firestore `documentId` / `__name__` descending (lexicographic order).

Timeframe is not present at the top level in current FlowRun docs. For MVP we extract timeframe from the nested step with `stepType == "OHLCV_EXPORT"` (use `step.timeframe`, else `step.inputs.timeframe`) and do timeframe matching in code while scanning recent docs per symbol.

## Observed FlowRun shape (sample)

From a sampled document in `flow_runs/*`:

- top-level fields: `schemaVersion`, `runId`, `flowKey`, `status`, `createdAt`, `updatedAt`, `trigger`, `scope`, `steps`
- `scope` contains at least `symbol`
- `steps` is a map `{stepId -> stepObj}`; each step commonly has `stepType`, `status`, and may have `timeframe`, `inputs`, `outputs`, `dependsOn`

## REST contract (v1)

### Authentication

- Client sends: `Authorization: Bearer <API_KEY>`
- Service config: `API_KEY` in env (required)
- Missing/invalid key → `401` (no sensitive detail)

### Endpoint (MVP)

`POST /v1/flow-runs/latest`

Request:

```json
{
  "combinations": [
    { "symbol": "BTCUSDT", "timeframe": "1m" },
    { "symbol": "BTCUSDT", "timeframe": "4h" }
  ],
  "limitPerCombo": 3,
  "scan": {
    "pageSize": 50,
    "maxDocsScannedPerSymbol": 500
  }
}
```

Rules:

- `combinations.length <= MAX_COMBINATIONS` (env; default `50`)
- `limitPerCombo`: default `3`; allow only `1..3` (or enforce `== 3` if preferred)
- `symbol` and `timeframe`: non-empty strings; trim whitespace

Response (shape):

```json
{
  "results": [
    {
      "combo": { "symbol": "BTCUSDT", "timeframe": "1m" },
      "docs": [
        {
          "docId": "20260104-150000_BTCUSDT_1tf1m",
          "runId": "20260104-150000_BTCUSDT_1tf1m",
          "status": "SUCCEEDED",
          "flowKey": "manual_month_report_v1",
          "createdAt": "2025-12-30T12:00:00Z",
          "updatedAt": "2025-12-30T12:05:00Z",
          "steps": [
            { "stepId": "ohlcv_export_1m", "stepType": "OHLCV_EXPORT", "status": "SUCCEEDED" },
            { "stepId": "charts_1m", "stepType": "CHART_EXPORT", "status": "SUCCEEDED" }
          ]
        }
      ],
      "meta": { "scanned": 120, "partial": false }
    }
  ],
  "errors": []
}
```

Notes:

- Per-doc “signs” (requested): `docId` + list of steps and their statuses. Include `stepType` as well.
- `meta.partial=true` if we hit `maxDocsScannedPerSymbol` before collecting `limitPerCombo`.
- `errors[]` can capture per-combination validation problems without failing the whole batch.

### HTTP errors

- `401 UNAUTHORIZED`: auth failed
- `400 BAD_REQUEST`: invalid JSON / schema
- `413 PAYLOAD_TOO_LARGE`: too many combinations
- `500 INTERNAL`: unexpected
- `503 UNAVAILABLE`: Firestore unavailable

## Query & matching algorithm (MVP)

### Extract timeframe from a document

1. Take `steps` map.
2. Find a step where `stepType == "OHLCV_EXPORT"`.
3. Timeframe:
   - use `step.timeframe` if present, else
   - use `step.inputs.timeframe` if present
4. If no such step or timeframe missing → skip the document for timeframe matching.

### Batch processing

1. Group request combinations by `symbol`.
2. For each `symbol`, track required `timeframe` values and counts to collect (3 each).
3. Query Firestore for this `symbol` only:
   - `where("scope.symbol", "==", symbol)`
   - `orderBy(documentId(), "desc")` (i.e., `__name__ desc`)
   - paginate with `pageSize`
4. For each document in descending docId order:
   - extract timeframe (above)
   - if timeframe matches one of the requested ones for this symbol and that bucket has < 3 docs, append it
5. Stop for this symbol when either:
   - all timeframes have enough docs, or
   - scanned docs reaches `maxDocsScannedPerSymbol`

## Firestore indexes (required)

Current queries with `orderBy __name__ desc` in `<FIRESTORE_DATABASE_ID>/flow_runs` fail with `FAILED_PRECONDITION` (“The query requires an index”). Plan includes creating composite indexes.

Recommended index for the MVP query (`scope.symbol` equality + `__name__ desc`):

```bash
gcloud firestore indexes composite create \
  --project=<GCP_PROJECT_ID> \
  --database=<FIRESTORE_DATABASE_ID> \
  --collection-group=flow_runs \
  --query-scope=collection \
  --field-config=field-path=scope.symbol,order=ascending \
  --field-config=field-path=__name__,order=descending
```

Optional index for debugging “latest by name” without filters:

```bash
gcloud firestore indexes composite create \
  --project=<GCP_PROJECT_ID> \
  --database=<FIRESTORE_DATABASE_ID> \
  --collection-group=flow_runs \
  --query-scope=collection \
  --field-config=field-path=__name__,order=descending
```

Verify indexes:

```bash
gcloud firestore indexes composite list \
  --project=<GCP_PROJECT_ID> \
  --database=<FIRESTORE_DATABASE_ID> \
  --filter=COLLECTION_GROUP:flow_runs
```

## Deployment (high-level)

- Platform: Cloud Functions gen2 (HTTP) in `<GCP_REGION>`
- Runtime: Node.js + Express
- Env vars:
  - `API_KEY` (required)
  - `FIRESTORE_DATABASE_ID=<FIRESTORE_DATABASE_ID>`
  - `FIRESTORE_COLLECTION=flow_runs`
  - `MAX_COMBINATIONS=50`
  - `DEFAULT_PAGE_SIZE=50`
  - `DEFAULT_MAX_SCAN_PER_SYMBOL=500`

## Tests (MVP)

- Auth:
  - missing/invalid header → `401`
  - valid header → ok
- Request validation:
  - malformed JSON / wrong types → `400`
  - `combinations.length > MAX_COMBINATIONS` → `413`
- Timeframe extraction:
  - OHLCV_EXPORT present → extracted
  - OHLCV_EXPORT missing → skip
- Scanning behavior:
  - collects 3 per timeframe when available
  - stops at `maxDocsScannedPerSymbol` and marks `partial=true`

## Observability (MVP)

Structured JSON logs to stdout (Cloud Logging ingestion).

Minimum event taxonomy:

- `http_request_received`
- `auth_failed`
- `query_started`
- `query_page_fetched`
- `doc_timeframe_extracted`
- `combo_satisfied`
- `scan_limit_reached`
- `request_finished`

Required log fields: `service`, `env`, `event`, `severity`, `requestId`.
Recommended fields when relevant: `symbol`, `timeframe`, `scanned`, `foundCount`, `durationMs`, `error.code`.

## Assumptions / constraints

- “Latest by docId” works as “latest by time” because docId has a monotonic time prefix like `YYYYMMDD-HHMMSS_...` (single timezone, preferably UTC).
- Timeframe is consistent across nested steps; OHLCV_EXPORT exists in most FlowRun docs.
- Because timeframe is not indexable at a stable top-level path, timeframe filtering is done in code; this can increase read cost, bounded by `maxDocsScannedPerSymbol` and `pageSize`.
