# Architecture Overview

## Component
`flowrun-query-api` is an HTTP API service that reads Firestore `flow_runs` documents and returns latest documents by requested `(symbol, timeframe)` combinations.

## In scope
- HTTP endpoint `POST /v1/flow-runs/latest`.
- Static API key authentication.
- Firestore read queries and result shaping.
- Structured operational logging.

## Out of scope
- Writing or mutating `flow_runs` documents.
- OAuth/JWT user auth.
- Multi-tenant authorization rules.
- Data model migrations for legacy documents.

## Runtime placement
- Deploy as Google Cloud Functions gen2 HTTP function in `<GCP_REGION>`.
- Runtime stack: Node.js + Express.
- Firestore database: `projects/<GCP_PROJECT_ID>/databases/<FIRESTORE_DATABASE_ID>`.

## Core data flow
1. Receive request with batch combinations.
2. Validate auth and request body.
3. Group combinations by symbol.
4. For each symbol: scan `flow_runs` in descending `docId`.
5. Extract timeframe from `OHLCV_EXPORT` step and bucket results per timeframe.
6. Return up to 3 docs per requested combination with partial markers if limits are reached.
