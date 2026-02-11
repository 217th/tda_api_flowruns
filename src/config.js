function parsePositiveInt(value, fallback) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function loadConfig(env) {
  const firestoreProjectId =
    env.FIRESTORE_PROJECT_ID || env.GOOGLE_CLOUD_PROJECT || env.GCLOUD_PROJECT || "";
  const firestoreDatabaseId = env.FIRESTORE_DATABASE_ID || "(default)";

  return {
    serviceName: env.SERVICE_NAME || "flowrun-query-api",
    envName: env.ENV || "dev",
    logLevel: env.LOG_LEVEL || "INFO",
    apiKey: env.API_KEY || "",
    firestore: {
      projectId: firestoreProjectId,
      databaseId: firestoreDatabaseId,
      collection: env.FIRESTORE_COLLECTION || "flow_runs"
    },
    limits: {
      maxCombinations: parsePositiveInt(env.MAX_COMBINATIONS, 50),
      defaultLimitPerCombo: parsePositiveInt(env.DEFAULT_LIMIT_PER_COMBO, 3),
      defaultPageSize: parsePositiveInt(env.DEFAULT_PAGE_SIZE, 50),
      defaultMaxDocsScannedPerSymbol: parsePositiveInt(env.DEFAULT_MAX_SCAN_PER_SYMBOL, 500)
    }
  };
}

module.exports = {
  loadConfig
};
