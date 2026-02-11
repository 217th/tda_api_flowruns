# Error and Retry Model

## HTTP error mapping

| HTTP | Code | When |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | malformed JSON, schema violations, unsupported field values |
| 401 | `UNAUTHORIZED` | missing or invalid `Authorization: Bearer` key |
| 413 | `TOO_MANY_COMBINATIONS` | `combinations.length > MAX_COMBINATIONS` |
| 500 | `INTERNAL_ERROR` | unexpected runtime failure |
| 503 | `FIRESTORE_UNAVAILABLE` | Firestore transient failure or backend unavailable |

## Error response shape
```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "request validation failed",
    "details": [
      { "path": "combinations[0].symbol", "reason": "must be non-empty string" }
    ]
  }
}
```

## Retry model
- API itself does not auto-retry per request.
- Firestore read retries may be applied at SDK level for transient failures.
- If a symbol cannot gather enough docs before scan limit, response is successful with `meta.partial=true` for affected combinations.

## Domain-level partial behavior
- Partial is not an error status.
- `meta.partial=true` means bounded scan reached before collecting target count.
- Clients can choose to:
  - accept partial result, or
  - issue follow-up request with higher scan budget if allowed.

## Security and privacy in errors
- Never include secret values (`API_KEY`, tokens, IAM credentials) in messages.
- Do not dump raw Firestore document payloads in errors.
- Validation details include paths and reasons only.

