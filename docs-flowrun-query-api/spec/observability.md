# Observability

## Logging backend and format
- Backend: Google Cloud Logging
- Transport: stdout/stderr from Cloud Functions runtime
- Format: structured JSON per log entry

## Required fields (every log)
- `service`: stable service name (`flowrun-query-api`)
- `env`: `dev|staging|prod`
- `event`: stable snake_case event name
- `severity`: `DEBUG|INFO|WARNING|ERROR`
- `message`: short human-readable summary
- `time`: RFC3339 timestamp
- `requestId`: request correlation id

## Recommended fields
- `symbol`
- `timeframe`
- `combinationCount`
- `scanned`
- `foundCount`
- `partial`
- `durationMs`
- `error.code`

## Event catalog (MVP)

| Event | Severity | When | Required extras |
| --- | --- | --- | --- |
| `http_request_received` | INFO | request enters handler | `requestId` |
| `auth_failed` | WARNING | invalid/missing API key | `requestId` |
| `request_validation_failed` | WARNING | body schema invalid | `requestId`, `error.code` |
| `query_started` | INFO | symbol processing starts | `requestId`, `symbol` |
| `query_page_fetched` | INFO | Firestore page read | `requestId`, `symbol`, `scanned` |
| `doc_timeframe_extracted` | DEBUG | timeframe extracted from a doc | `requestId`, `symbol`, `timeframe` |
| `combo_satisfied` | INFO | target count reached for combo | `requestId`, `symbol`, `timeframe`, `foundCount` |
| `scan_limit_reached` | WARNING | max scan reached before full result | `requestId`, `symbol`, `scanned` |
| `request_finished` | INFO | response sent | `requestId`, `durationMs`, `partial` |
| `request_failed` | ERROR | unhandled error path | `requestId`, `error.code` |

## Execution flow mapping
1. `http_request_received`
2. `auth_failed` or continue
3. `request_validation_failed` or continue
4. `query_started` per symbol
5. repeated: `query_page_fetched`, `doc_timeframe_extracted`
6. `combo_satisfied` (when reached)
7. optional `scan_limit_reached`
8. `request_finished`

## Security and privacy rules
- Never log `API_KEY`, access tokens, or authorization headers.
- Never log entire Firestore document payloads.
- Log document identifiers and compact counters only.
- Keep error messages sanitized and non-sensitive.

