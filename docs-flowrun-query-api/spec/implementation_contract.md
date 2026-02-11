# Implementation Contract

## Endpoint
- Method: `POST`
- Path: `/v1/flow-runs/latest`
- Auth: `Authorization: Bearer <API_KEY>`

## Request schema
```json
{
  "type": "object",
  "required": ["combinations"],
  "additionalProperties": false,
  "properties": {
    "combinations": {
      "type": "array",
      "minItems": 1,
      "maxItems": 50,
      "items": {
        "type": "object",
        "required": ["symbol", "timeframe"],
        "additionalProperties": false,
        "properties": {
          "symbol": { "type": "string", "minLength": 1, "maxLength": 64 },
          "timeframe": { "type": "string", "minLength": 1, "maxLength": 32 }
        }
      }
    },
    "limitPerCombo": { "type": "integer", "minimum": 1, "maximum": 3, "default": 3 },
    "scan": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "pageSize": { "type": "integer", "minimum": 1, "maximum": 200, "default": 50 },
        "maxDocsScannedPerSymbol": { "type": "integer", "minimum": 1, "maximum": 5000, "default": 500 }
      }
    }
  }
}
```

## Response schema (simplified)
```json
{
  "results": [
    {
      "combo": { "symbol": "BTCUSDT", "timeframe": "1m" },
      "docs": [
        {
          "docId": "20260104-150000_BTCUSDT_1tf1m",
          "runId": "20260104-150000_BTCUSDT_1tf1m",
          "flowKey": "manual_month_report_v1",
          "status": "SUCCEEDED",
          "createdAt": "2026-01-04T15:00:00Z",
          "updatedAt": "2026-01-04T15:05:00Z",
          "steps": [
            { "stepId": "ohlcv_export_1m", "stepType": "OHLCV_EXPORT", "status": "SUCCEEDED" }
          ]
        }
      ],
      "meta": { "scanned": 120, "partial": false }
    }
  ],
  "errors": []
}
```

## Per-document output fields
- Required:
  - `docId`
  - `steps[]` with `stepId`, `stepType`, `status`
- Included for context:
  - `runId`, `flowKey`, `status`, `createdAt`, `updatedAt`

## Timeframe extraction rule
1. Parse `steps` map.
2. Find first step where `stepType == "OHLCV_EXPORT"`.
3. Use `step.timeframe`; fallback to `step.inputs.timeframe`.
4. If no timeframe can be extracted, document is skipped.

## Matching and ordering rules
- For each symbol:
  - Query Firestore by `scope.symbol`.
  - Iterate in descending document name (`__name__`).
  - Assign document to timeframe bucket based on extracted timeframe.
- Stop when each requested timeframe has `limitPerCombo` docs, or scan limit is reached.

## Invariants
- No document writes are performed.
- The same document may appear in only one `(symbol,timeframe)` bucket within one request.
- Scan limits cap Firestore read usage.

