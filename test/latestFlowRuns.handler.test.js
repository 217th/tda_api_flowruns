const test = require("node:test");
const assert = require("node:assert/strict");

const { createLatestFlowRunsHandler } = require("../src/handlers/latestFlowRuns");
const { toComboKey } = require("../src/services/flowRunQueryService");

function createRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    }
  };
}

test("latestFlowRunsHandler returns 400 for invalid request", async () => {
  const handler = createLatestFlowRunsHandler({
    config: {
      limits: {
        maxCombinations: 10,
        defaultLimitPerCombo: 3,
        defaultPageSize: 50,
        defaultMaxDocsScannedPerSymbol: 500
      }
    },
    flowRunQueryService: {
      collectLatestByCombinations: async () => ({ docsByComboKey: new Map(), metaByComboKey: new Map() })
    },
    logger: { log: () => {} }
  });

  const req = {
    body: { combinations: [] },
    requestId: "r-1",
    startedAtMs: Date.now()
  };
  const res = createRes();

  await handler(req, res, () => {});
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error.code, "INVALID_REQUEST");
});

test("latestFlowRunsHandler returns mapped results for valid request", async () => {
  const combo = { symbol: "BTCUSDT", timeframe: "1m" };
  const key = toComboKey(combo.symbol, combo.timeframe);
  const docsByComboKey = new Map([
    [
      key,
      [
        {
          docId: "20260105-050000_BTCUSDT_demo",
          steps: [{ stepId: "s1", stepType: "OHLCV_EXPORT", status: "SUCCEEDED" }]
        }
      ]
    ]
  ]);
  const metaByComboKey = new Map([[key, { scanned: 3, partial: false }]]);

  const handler = createLatestFlowRunsHandler({
    config: {
      limits: {
        maxCombinations: 10,
        defaultLimitPerCombo: 3,
        defaultPageSize: 50,
        defaultMaxDocsScannedPerSymbol: 500
      }
    },
    flowRunQueryService: {
      collectLatestByCombinations: async () => ({ docsByComboKey, metaByComboKey })
    },
    logger: { log: () => {} }
  });

  const req = {
    body: { combinations: [combo] },
    requestId: "r-2",
    startedAtMs: Date.now()
  };
  const res = createRes();

  await handler(req, res, () => {});
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.results.length, 1);
  assert.equal(res.body.results[0].docs[0].docId, "20260105-050000_BTCUSDT_demo");
  assert.equal(res.body.results[0].meta.partial, false);
});

