function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toTrimmedString(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function validateLatestFlowRunsRequest({ body, config }) {
  const errors = [];

  if (!isPlainObject(body)) {
    return {
      ok: false,
      errors: [{ path: "body", reason: "must be a JSON object" }]
    };
  }

  const combinations = body.combinations;
  if (!Array.isArray(combinations) || combinations.length === 0) {
    errors.push({ path: "combinations", reason: "must be a non-empty array" });
  }

  if (
    Array.isArray(combinations) &&
    combinations.length > config.limits.maxCombinations
  ) {
    return {
      ok: false,
      status: 413,
      code: "TOO_MANY_COMBINATIONS",
      errors: [
        {
          path: "combinations",
          reason: `must contain at most ${config.limits.maxCombinations} items`
        }
      ]
    };
  }

  const normalizedCombinations = [];
  if (Array.isArray(combinations)) {
    combinations.forEach((combo, index) => {
      if (!isPlainObject(combo)) {
        errors.push({
          path: `combinations[${index}]`,
          reason: "must be an object"
        });
        return;
      }

      const symbol = toTrimmedString(combo.symbol);
      const timeframe = toTrimmedString(combo.timeframe);

      if (!symbol) {
        errors.push({
          path: `combinations[${index}].symbol`,
          reason: "must be a non-empty string"
        });
      }

      if (!timeframe) {
        errors.push({
          path: `combinations[${index}].timeframe`,
          reason: "must be a non-empty string"
        });
      }

      normalizedCombinations.push({ symbol, timeframe });
    });
  }

  let limitPerCombo = config.limits.defaultLimitPerCombo;
  if (typeof body.limitPerCombo !== "undefined") {
    if (!Number.isInteger(body.limitPerCombo)) {
      errors.push({ path: "limitPerCombo", reason: "must be an integer" });
    } else if (body.limitPerCombo < 1 || body.limitPerCombo > 3) {
      errors.push({
        path: "limitPerCombo",
        reason: "must be between 1 and 3"
      });
    } else {
      limitPerCombo = body.limitPerCombo;
    }
  }

  let pageSize = config.limits.defaultPageSize;
  let maxDocsScannedPerSymbol = config.limits.defaultMaxDocsScannedPerSymbol;
  if (typeof body.scan !== "undefined") {
    if (!isPlainObject(body.scan)) {
      errors.push({ path: "scan", reason: "must be an object" });
    } else {
      if (typeof body.scan.pageSize !== "undefined") {
        if (!Number.isInteger(body.scan.pageSize) || body.scan.pageSize < 1) {
          errors.push({
            path: "scan.pageSize",
            reason: "must be an integer greater than 0"
          });
        } else {
          pageSize = body.scan.pageSize;
        }
      }

      if (typeof body.scan.maxDocsScannedPerSymbol !== "undefined") {
        if (
          !Number.isInteger(body.scan.maxDocsScannedPerSymbol) ||
          body.scan.maxDocsScannedPerSymbol < 1
        ) {
          errors.push({
            path: "scan.maxDocsScannedPerSymbol",
            reason: "must be an integer greater than 0"
          });
        } else {
          maxDocsScannedPerSymbol = body.scan.maxDocsScannedPerSymbol;
        }
      }
    }
  }

  if (errors.length > 0) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_REQUEST",
      errors
    };
  }

  return {
    ok: true,
    value: {
      combinations: normalizedCombinations,
      limitPerCombo,
      pageSize,
      maxDocsScannedPerSymbol
    }
  };
}

module.exports = {
  validateLatestFlowRunsRequest
};

