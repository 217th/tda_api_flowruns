const test = require("node:test");
const assert = require("node:assert/strict");

const {
  validateLatestFlowRunsRequest
} = require("../src/validation/latestFlowRunsRequest");

const config = {
  limits: {
    maxCombinations: 2,
    defaultLimitPerCombo: 3,
    defaultPageSize: 50,
    defaultMaxDocsScannedPerSymbol: 500
  }
};

test("validation accepts valid request", () => {
  const result = validateLatestFlowRunsRequest({
    body: {
      combinations: [{ symbol: "BTCUSDT", timeframe: "1m" }],
      limitPerCombo: 2,
      scan: { pageSize: 25, maxDocsScannedPerSymbol: 100 }
    },
    config
  });

  assert.equal(result.ok, true);
  assert.equal(result.value.limitPerCombo, 2);
  assert.equal(result.value.pageSize, 25);
});

test("validation returns 413 when combinations exceed max", () => {
  const result = validateLatestFlowRunsRequest({
    body: {
      combinations: [
        { symbol: "BTCUSDT", timeframe: "1m" },
        { symbol: "ETHUSDT", timeframe: "1m" },
        { symbol: "SOLUSDT", timeframe: "1m" }
      ]
    },
    config
  });

  assert.equal(result.ok, false);
  assert.equal(result.status, 413);
  assert.equal(result.code, "TOO_MANY_COMBINATIONS");
});

test("validation returns 400 for malformed fields", () => {
  const result = validateLatestFlowRunsRequest({
    body: {
      combinations: [{ symbol: "", timeframe: 10 }],
      limitPerCombo: 5
    },
    config
  });

  assert.equal(result.ok, false);
  assert.equal(result.status, 400);
  assert.equal(result.code, "INVALID_REQUEST");
  assert.ok(Array.isArray(result.errors));
  assert.ok(result.errors.length >= 2);
});

