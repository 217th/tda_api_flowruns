const { validateLatestFlowRunsRequest } = require("../validation/latestFlowRunsRequest");
const { toComboKey } = require("../services/flowRunQueryService");

function createLatestFlowRunsHandler({ config, flowRunQueryService, logger }) {
  const safeLogger =
    logger && typeof logger.log === "function"
      ? logger
      : { log: () => {} };
  return async function latestFlowRunsHandler(req, res, next) {
    try {
      const validation = validateLatestFlowRunsRequest({
        body: req.body,
        config
      });

      if (!validation.ok) {
        const status = validation.status || 400;
        safeLogger.log({
          severity: "WARNING",
          event: "request_validation_failed",
          requestId: req.requestId,
          error: { code: validation.code || "INVALID_REQUEST" }
        });
        res.status(status).json({
          error: {
            code: validation.code || "INVALID_REQUEST",
            message: "request validation failed",
            details: validation.errors || []
          }
        });
        return;
      }

      const params = validation.value;
      const queryResult = await flowRunQueryService.collectLatestByCombinations({
        ...params,
        onEvent: ({ severity, event, ...extra }) =>
          safeLogger.log({
            severity,
            event,
            requestId: req.requestId,
            ...extra
          })
      });
      const results = params.combinations.map((combo) => {
        const key = toComboKey(combo.symbol, combo.timeframe);
        return {
          combo,
          docs: queryResult.docsByComboKey.get(key) || [],
          meta: queryResult.metaByComboKey.get(key) || {
            scanned: 0,
            partial: true
          }
        };
      });

      res.status(200).json({
        results,
        errors: []
      });
      safeLogger.log({
        severity: "INFO",
        event: "request_finished",
        requestId: req.requestId,
        durationMs: Date.now() - (req.startedAtMs || Date.now()),
        partial: results.some((item) => item.meta.partial)
      });
    } catch (error) {
      next(error);
    }
  };
}

module.exports = {
  createLatestFlowRunsHandler
};
