let getDocumentIdFieldPath = () => "__name__";
try {
  const { FieldPath } = require("@google-cloud/firestore");
  if (FieldPath && typeof FieldPath.documentId === "function") {
    getDocumentIdFieldPath = () => FieldPath.documentId();
  }
} catch (_error) {
  getDocumentIdFieldPath = () => "__name__";
}

function toComboKey(symbol, timeframe) {
  return `${symbol}::${timeframe}`;
}

function sanitizeString(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function extractTimeframeFromFlowRun(flowRun) {
  if (!flowRun || typeof flowRun !== "object") {
    return "";
  }

  const steps = flowRun.steps;
  if (!steps || typeof steps !== "object") {
    return "";
  }

  for (const step of Object.values(steps)) {
    if (!step || typeof step !== "object") {
      continue;
    }
    if (step.stepType !== "OHLCV_EXPORT") {
      continue;
    }

    const direct = sanitizeString(step.timeframe);
    if (direct) {
      return direct;
    }

    const fromInputs =
      step.inputs && typeof step.inputs === "object"
        ? sanitizeString(step.inputs.timeframe)
        : "";
    if (fromInputs) {
      return fromInputs;
    }
  }

  return "";
}

function mapStepStatuses(steps) {
  if (!steps || typeof steps !== "object") {
    return [];
  }

  return Object.entries(steps).map(([stepId, step]) => ({
    stepId,
    stepType: sanitizeString(step && step.stepType),
    status: sanitizeString(step && step.status)
  }));
}

function mapFlowRunDocument(docId, flowRun) {
  return {
    docId,
    runId: sanitizeString(flowRun && flowRun.runId),
    flowKey: sanitizeString(flowRun && flowRun.flowKey),
    status: sanitizeString(flowRun && flowRun.status),
    createdAt:
      flowRun && typeof flowRun.createdAt !== "undefined" ? flowRun.createdAt : null,
    updatedAt:
      flowRun && typeof flowRun.updatedAt !== "undefined" ? flowRun.updatedAt : null,
    steps: mapStepStatuses(flowRun && flowRun.steps)
  };
}

function allTargetsSatisfied(countByTimeframe, targetCount) {
  for (const count of countByTimeframe.values()) {
    if (count < targetCount) {
      return false;
    }
  }
  return true;
}

async function scanSymbolDocuments({
  collectionRef,
  symbol,
  requiredTimeframes,
  targetCount,
  pageSize,
  maxDocsScannedPerSymbol,
  onEvent
}) {
  const foundByTimeframe = new Map();
  const countByTimeframe = new Map();
  for (const timeframe of requiredTimeframes) {
    foundByTimeframe.set(timeframe, []);
    countByTimeframe.set(timeframe, 0);
  }

  let scanned = 0;
  let cursor = null;

  onEvent({
    severity: "INFO",
    event: "query_started",
    symbol
  });

  while (
    scanned < maxDocsScannedPerSymbol &&
    !allTargetsSatisfied(countByTimeframe, targetCount)
  ) {
    let query = collectionRef
      .where("scope.symbol", "==", symbol)
      .orderBy(getDocumentIdFieldPath(), "desc")
      .limit(pageSize);

    if (cursor) {
      query = query.startAfter(cursor);
    }

    const snapshot = await query.get();
    if (snapshot.empty) {
      break;
    }
    onEvent({
      severity: "INFO",
      event: "query_page_fetched",
      symbol,
      scanned
    });

    for (const doc of snapshot.docs) {
      scanned += 1;
      const data = doc.data() || {};
      const timeframe = extractTimeframeFromFlowRun(data);
      onEvent({
        severity: "DEBUG",
        event: "doc_timeframe_extracted",
        symbol,
        timeframe
      });
      if (!requiredTimeframes.has(timeframe)) {
        if (scanned >= maxDocsScannedPerSymbol) {
          break;
        }
        continue;
      }

      const currentCount = countByTimeframe.get(timeframe) || 0;
      if (currentCount < targetCount) {
        foundByTimeframe.get(timeframe).push(mapFlowRunDocument(doc.id, data));
        countByTimeframe.set(timeframe, currentCount + 1);
        if (currentCount + 1 === targetCount) {
          onEvent({
            severity: "INFO",
            event: "combo_satisfied",
            symbol,
            timeframe,
            foundCount: currentCount + 1
          });
        }
      }

      if (scanned >= maxDocsScannedPerSymbol) {
        break;
      }
      if (allTargetsSatisfied(countByTimeframe, targetCount)) {
        break;
      }
    }

    cursor = snapshot.docs[snapshot.docs.length - 1];
    if (snapshot.size < pageSize) {
      break;
    }
  }

  const partial = !allTargetsSatisfied(countByTimeframe, targetCount);
  if (partial) {
    onEvent({
      severity: "WARNING",
      event: "scan_limit_reached",
      symbol,
      scanned
    });
  }
  return { foundByTimeframe, scanned, partial };
}

function groupBySymbol(combinations) {
  const grouped = new Map();
  for (const combo of combinations) {
    const symbol = sanitizeString(combo.symbol);
    const timeframe = sanitizeString(combo.timeframe);
    if (!grouped.has(symbol)) {
      grouped.set(symbol, new Set());
    }
    grouped.get(symbol).add(timeframe);
  }
  return grouped;
}

function createFlowRunQueryService({ firestore, config }) {
  const collectionRef = firestore.collection(config.firestore.collection);

  async function collectLatestByCombinations({
    combinations,
    limitPerCombo,
    pageSize,
    maxDocsScannedPerSymbol,
    onEvent = () => {}
  }) {
    const grouped = groupBySymbol(combinations);
    const docsByComboKey = new Map();
    const metaByComboKey = new Map();

    for (const [symbol, timeframes] of grouped.entries()) {
      const result = await scanSymbolDocuments({
        collectionRef,
        symbol,
        requiredTimeframes: timeframes,
        targetCount: limitPerCombo,
        pageSize,
        maxDocsScannedPerSymbol,
        onEvent
      });

      for (const timeframe of timeframes.values()) {
        const key = toComboKey(symbol, timeframe);
        docsByComboKey.set(key, result.foundByTimeframe.get(timeframe) || []);
        metaByComboKey.set(key, {
          scanned: result.scanned,
          partial: result.partial
        });
      }
    }

    return { docsByComboKey, metaByComboKey };
  }

  return {
    collectLatestByCombinations
  };
}

module.exports = {
  createFlowRunQueryService,
  extractTimeframeFromFlowRun,
  mapFlowRunDocument,
  toComboKey
};
