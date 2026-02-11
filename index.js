const { createApp } = require("./src/app");
const { loadConfig } = require("./src/config");
const { Firestore } = require("@google-cloud/firestore");
const { createFlowRunQueryService } = require("./src/services/flowRunQueryService");
const { createLatestFlowRunsHandler } = require("./src/handlers/latestFlowRuns");
const { createLogger } = require("./src/logging/logger");

const config = loadConfig(process.env);
const logger = createLogger({
  serviceName: config.serviceName,
  envName: config.envName,
  level: config.logLevel
});
const firestore = new Firestore({
  projectId: config.firestore.projectId,
  databaseId: config.firestore.databaseId
});
const flowRunQueryService = createFlowRunQueryService({ firestore, config });
const handlers = {
  latestFlowRunsHandler: createLatestFlowRunsHandler({
    config,
    flowRunQueryService,
    logger
  })
};
const app = createApp({ config, handlers, logger });

module.exports = { app };
