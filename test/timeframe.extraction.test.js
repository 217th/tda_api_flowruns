const test = require("node:test");
const assert = require("node:assert/strict");

const {
  extractTimeframeFromFlowRun
} = require("../src/services/flowRunQueryService");

test("extractTimeframeFromFlowRun uses step.timeframe", () => {
  const flowRun = {
    steps: {
      a: {
        stepType: "OHLCV_EXPORT",
        timeframe: "1m"
      }
    }
  };

  assert.equal(extractTimeframeFromFlowRun(flowRun), "1m");
});

test("extractTimeframeFromFlowRun falls back to inputs.timeframe", () => {
  const flowRun = {
    steps: {
      a: {
        stepType: "OHLCV_EXPORT",
        inputs: {
          timeframe: "4h"
        }
      }
    }
  };

  assert.equal(extractTimeframeFromFlowRun(flowRun), "4h");
});

test("extractTimeframeFromFlowRun returns empty when not found", () => {
  const flowRun = {
    steps: {
      a: {
        stepType: "CHART_EXPORT",
        timeframe: "1m"
      }
    }
  };

  assert.equal(extractTimeframeFromFlowRun(flowRun), "");
});

