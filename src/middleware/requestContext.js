const { randomUUID } = require("crypto");

function createRequestContextMiddleware({ logger }) {
  return function requestContextMiddleware(req, _res, next) {
    req.requestId = req.headers["x-request-id"] || randomUUID();
    req.startedAtMs = Date.now();

    logger.log({
      severity: "INFO",
      event: "http_request_received",
      requestId: req.requestId,
      method: req.method,
      path: req.path
    });

    next();
  };
}

module.exports = {
  createRequestContextMiddleware
};

