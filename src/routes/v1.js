const express = require("express");

function createV1Router({ handlers, middleware }) {
  const router = express.Router();

  router.post(
    "/flow-runs/latest",
    middleware.apiKeyAuthMiddleware,
    handlers.latestFlowRunsHandler
  );

  return router;
}

module.exports = {
  createV1Router
};
