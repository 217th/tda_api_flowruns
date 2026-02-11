function extractBearerToken(authorization) {
  if (!authorization || typeof authorization !== "string") {
    return "";
  }

  const [scheme, token] = authorization.trim().split(/\s+/, 2);
  if (!scheme || !token) {
    return "";
  }
  if (scheme.toLowerCase() !== "bearer") {
    return "";
  }
  return token;
}

function createApiKeyAuthMiddleware({ apiKey, logger }) {
  const safeLogger =
    logger && typeof logger.log === "function"
      ? logger
      : { log: () => {} };
  return function apiKeyAuthMiddleware(req, res, next) {
    if (!apiKey) {
      safeLogger.log({
        severity: "ERROR",
        event: "request_failed",
        requestId: req.requestId,
        error: { code: "INTERNAL_ERROR" }
      });
      res.status(500).json({
        error: {
          code: "INTERNAL_ERROR",
          message: "api key is not configured"
        }
      });
      return;
    }

    const token = extractBearerToken(req.headers.authorization);
    if (!token || token !== apiKey) {
      safeLogger.log({
        severity: "WARNING",
        event: "auth_failed",
        requestId: req.requestId
      });
      res.status(401).json({
        error: {
          code: "UNAUTHORIZED",
          message: "invalid credentials"
        }
      });
      return;
    }

    next();
  };
}

module.exports = {
  createApiKeyAuthMiddleware,
  extractBearerToken
};
