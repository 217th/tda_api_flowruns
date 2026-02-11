# flowrun-query-api

HTTP API service for reading latest FlowRun documents from Firestore by `(symbol, timeframe)` combinations.

## Deployed endpoint

- Base URL: `https://<GCP_REGION>-<GCP_PROJECT_ID>.cloudfunctions.net/<FUNCTION_NAME>`
- Main method: `POST /v1/flow-runs/latest`
- Health check: `GET /healthz`

## Authentication

Use static bearer auth:

- Header: `Authorization: Bearer <API_KEY>`

If the key is missing or invalid, the API returns:

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "invalid credentials"
  }
}
```

## Request format

`POST /v1/flow-runs/latest`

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

### Field notes

- `combinations` (required): list of `{symbol, timeframe}` pairs.
- `limitPerCombo` (optional): integer `1..3` (default `3`).
- `scan.pageSize` (optional): positive integer page size for Firestore scanning.
- `scan.maxDocsScannedPerSymbol` (optional): positive integer hard cap per symbol.

## Successful response

```json
{
  "results": [
    {
      "combo": { "symbol": "BTCUSDT", "timeframe": "1m" },
      "docs": [
        {
          "docId": "20260105-050000_BTCUSDT_demo",
          "runId": "20260105-050000_BTCUSDT_demo",
          "flowKey": "manual_month_report_v1",
          "status": "SUCCEEDED",
          "createdAt": "2026-01-05T05:00:00Z",
          "updatedAt": "2026-01-05T05:05:00Z",
          "steps": [
            { "stepId": "ohlcv_export_1m", "stepType": "OHLCV_EXPORT", "status": "SUCCEEDED" }
          ]
        }
      ],
      "meta": {
        "scanned": 120,
        "partial": false
      }
    }
  ],
  "errors": []
}
```

### `meta.partial`

- `false`: target amount was collected for the combination.
- `true`: scan limit was reached before collecting enough docs.

## cURL examples

### 1) Unauthorized smoke (`401`)

```bash
FUNCTION_BASE_URL="https://<GCP_REGION>-<GCP_PROJECT_ID>.cloudfunctions.net/<FUNCTION_NAME>"
curl -i -X POST \
  "${FUNCTION_BASE_URL}/v1/flow-runs/latest" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid-key" \
  -d '{"combinations":[{"symbol":"BTCUSDT","timeframe":"1m"}]}'
```

### 2) Authorized request (`200`)

```bash
API_KEY_VALUE="<your_api_key>"
FUNCTION_BASE_URL="https://<GCP_REGION>-<GCP_PROJECT_ID>.cloudfunctions.net/<FUNCTION_NAME>"
curl -i -X POST \
  "${FUNCTION_BASE_URL}/v1/flow-runs/latest" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${API_KEY_VALUE}" \
  -d '{"combinations":[{"symbol":"BTCUSDT","timeframe":"1m"},{"symbol":"BTCUSDT","timeframe":"4h"}],"limitPerCombo":3}'
```

## Error codes

- `400 INVALID_REQUEST`: request schema validation failed.
- `401 UNAUTHORIZED`: invalid or missing bearer key.
- `413 TOO_MANY_COMBINATIONS`: combinations list exceeds configured max.
- `503 FIRESTORE_UNAVAILABLE`: transient Firestore/backend issue.
- `500 INTERNAL_ERROR`: unexpected internal failure.

## Operational notes

- Firestore DB: `<FIRESTORE_DATABASE_ID>`
- Collection: `flow_runs`
- Required Firestore composite index:
  - `scope.symbol` ascending
  - `__name__` descending

Detailed deployment and operations guide:

- `docs-flowrun-query-api/spec/deploy_and_envs.md`
