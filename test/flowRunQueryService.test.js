const test = require("node:test");
const assert = require("node:assert/strict");

const {
  createFlowRunQueryService,
  toComboKey
} = require("../src/services/flowRunQueryService");

class MockDoc {
  constructor(id, payload) {
    this.id = id;
    this._payload = payload;
  }

  data() {
    return this._payload;
  }
}

class MockQuery {
  constructor(allDocs, selectedSymbol) {
    this.allDocs = allDocs;
    this.selectedSymbol = selectedSymbol;
    this.cursorId = "";
    this.limitSize = 50;
  }

  where() {
    return this;
  }

  orderBy() {
    return this;
  }

  limit(size) {
    this.limitSize = size;
    return this;
  }

  startAfter(cursor) {
    this.cursorId = cursor.id;
    return this;
  }

  async get() {
    const filtered = this.allDocs
      .filter((item) => item.payload.scope.symbol === this.selectedSymbol)
      .sort((a, b) => (a.id < b.id ? 1 : -1));

    let startIndex = 0;
    if (this.cursorId) {
      const cursorIndex = filtered.findIndex((item) => item.id === this.cursorId);
      startIndex = cursorIndex >= 0 ? cursorIndex + 1 : filtered.length;
    }

    const page = filtered.slice(startIndex, startIndex + this.limitSize);
    const docs = page.map((item) => new MockDoc(item.id, item.payload));
    return {
      empty: docs.length === 0,
      docs,
      size: docs.length
    };
  }
}

class MockCollection {
  constructor(allDocs) {
    this.allDocs = allDocs;
    this.selectedSymbol = "";
  }

  where(_fieldPath, _op, value) {
    this.selectedSymbol = value;
    return new MockQuery(this.allDocs, this.selectedSymbol);
  }
}

class MockFirestore {
  constructor(allDocs) {
    this.allDocs = allDocs;
  }

  collection() {
    return new MockCollection(this.allDocs);
  }
}

function flowRun(symbol, timeframe) {
  return {
    scope: { symbol },
    runId: `run_${symbol}_${timeframe}`,
    flowKey: "fk",
    status: "SUCCEEDED",
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:01Z",
    steps: {
      s1: {
        stepType: "OHLCV_EXPORT",
        timeframe,
        status: "SUCCEEDED"
      }
    }
  };
}

test("collectLatestByCombinations returns latest docs per timeframe", async () => {
  const docs = [
    { id: "20260105-050000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "1m") },
    { id: "20260104-150000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "1m") },
    { id: "20260104-140000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "4h") },
    { id: "20260104-130000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "1m") },
    { id: "20260104-120000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "4h") }
  ];

  const config = {
    firestore: { collection: "flow_runs" }
  };
  const service = createFlowRunQueryService({
    firestore: new MockFirestore(docs),
    config
  });

  const result = await service.collectLatestByCombinations({
    combinations: [
      { symbol: "BTCUSDT", timeframe: "1m" },
      { symbol: "BTCUSDT", timeframe: "4h" }
    ],
    limitPerCombo: 2,
    pageSize: 2,
    maxDocsScannedPerSymbol: 10
  });

  const oneMinuteDocs = result.docsByComboKey.get(toComboKey("BTCUSDT", "1m"));
  const fourHourDocs = result.docsByComboKey.get(toComboKey("BTCUSDT", "4h"));

  assert.equal(oneMinuteDocs.length, 2);
  assert.equal(fourHourDocs.length, 2);
  assert.equal(oneMinuteDocs[0].docId, "20260105-050000_BTCUSDT_demo");
  assert.equal(fourHourDocs[0].docId, "20260104-140000_BTCUSDT_demo");
  assert.equal(result.metaByComboKey.get(toComboKey("BTCUSDT", "1m")).partial, false);
});

test("collectLatestByCombinations marks partial when scan limit is reached", async () => {
  const docs = [
    { id: "20260105-050000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "1m") },
    { id: "20260104-150000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "1m") },
    { id: "20260104-140000_BTCUSDT_demo", payload: flowRun("BTCUSDT", "4h") }
  ];

  const config = {
    firestore: { collection: "flow_runs" }
  };
  const service = createFlowRunQueryService({
    firestore: new MockFirestore(docs),
    config
  });

  const result = await service.collectLatestByCombinations({
    combinations: [{ symbol: "BTCUSDT", timeframe: "4h" }],
    limitPerCombo: 2,
    pageSize: 1,
    maxDocsScannedPerSymbol: 2
  });

  const key = toComboKey("BTCUSDT", "4h");
  assert.equal(result.docsByComboKey.get(key).length, 0);
  assert.equal(result.metaByComboKey.get(key).partial, true);
});

