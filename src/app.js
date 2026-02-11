const express = require("express");
const { createV1Router } = require("./routes/v1");
const { createApiKeyAuthMiddleware } = require("./middleware/auth");
const { createRequestContextMiddleware } = require("./middleware/requestContext");
const { normalizeError } = require("./errors/httpError");

function createApp({ config, handlers, logger }) {
  const app = express();
  const safeLogger =
    logger && typeof logger.log === "function"
      ? logger
      : { log: () => {} };
  const latestFlowRunsHandler =
    handlers && typeof handlers.latestFlowRunsHandler === "function"
      ? handlers.latestFlowRunsHandler
      : (_req, res) =>
          res.status(500).json({
            error: {
              code: "INTERNAL_ERROR",
              message: "latestFlowRuns handler is not configured"
            }
          });

  app.disable("x-powered-by");
  app.use(express.json({ limit: "1mb" }));
  app.use(createRequestContextMiddleware({ logger: safeLogger }));

  app.get("/healthz", (_req, res) => {
    res.status(200).json({
      ok: true,
      service: config.serviceName,
      env: config.envName
    });
  });

  app.use(
    "/v1",
    createV1Router({
      middleware: {
        apiKeyAuthMiddleware: createApiKeyAuthMiddleware({
          apiKey: config.apiKey,
          logger: safeLogger
        })
      },
      handlers: {
        latestFlowRunsHandler
      }
    })
  );

  app.use((err, req, res, _next) => {
    const normalized = normalizeError(err);
    safeLogger.log({
      severity: "ERROR",
      event: "request_failed",
      requestId: req.requestId,
      error: { code: normalized.code }
    });
    res.status(normalized.status).json({
      error: {
        code: normalized.code,
        message: normalized.message,
        details: normalized.details
      }
    });
  });

  return app;
}

module.exports = {
  createApp
};
